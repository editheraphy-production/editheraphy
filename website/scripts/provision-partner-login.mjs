#!/usr/bin/env node
/**
 * Provision a partner portal login from the command line — the same operation the
 * admin UI at /admin/partners performs, for when you'd rather not click through
 * the UI (e.g. first-time setup before the app is deployed).
 *
 * The password is read from the PORTAL_PASSWORD environment variable and is NEVER
 * written to this repo, logged in full, or stored anywhere but Supabase Auth's
 * hashed credential store.
 *
 * Usage — editor login (an editing team):
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   PORTAL_PASSWORD='<the issued password>' \
 *     node apps/editheraphy/scripts/provision-partner-login.mjs \
 *       --role editor --team creative-estates --email estatescreative@gmail.com \
 *       --name "Creative Estates team"
 *
 * Usage — photographer client login (client must already exist on that team):
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   PORTAL_PASSWORD='<the issued password>' \
 *     node apps/editheraphy/scripts/provision-partner-login.mjs \
 *       --role client --team creative-estates \
 *       --client "Allen Hall Photography" --email allenhallphotography@gmail.com
 *
 * Re-running for an email that already exists fails safely — Supabase rejects the
 * duplicate and nothing is changed.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.PORTAL_PASSWORD;

function arg(flag) {
  const i = process.argv.indexOf(flag);
  return i === -1 ? undefined : process.argv[i + 1];
}

const role = arg("--role") ?? "editor";
const teamSlug = arg("--team");
const email = arg("--email");
const displayName = arg("--name");
const clientName = arg("--client");

function fail(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

if (!url || !key)
  fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
if (!password) fail("Set PORTAL_PASSWORD to the password you are issuing.");
if (password.length < 8) fail("PORTAL_PASSWORD must be at least 8 characters.");
if (!teamSlug) fail("Pass --team <slug> (e.g. creative-estates).");
if (!email) fail("Pass --email <address>.");
if (!["editor", "client"].includes(role))
  fail("--role must be 'editor' or 'client'.");
if (role === "client" && !clientName) {
  fail('--client "<business name>" is required for a client login.');
}

const db = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: team, error: teamErr } = await db
  .from("edi_partner_teams")
  .select("id, display_name")
  .eq("slug", teamSlug)
  .maybeSingle();

if (teamErr) fail(`Could not read teams: ${teamErr.message}`);
if (!team)
  fail(`No partner team with slug "${teamSlug}". Run the seed file first.`);

let partnerClientId;
if (role === "client") {
  const { data: client, error: clientErr } = await db
    .from("edi_partner_clients")
    .select("id, auth_user_id")
    .eq("partner_team_id", team.id)
    .eq("business_name", clientName)
    .maybeSingle();

  if (clientErr) fail(`Could not read clients: ${clientErr.message}`);
  if (!client) {
    fail(
      `No client "${clientName}" on ${team.display_name}. The editing team adds clients from their dashboard first.`,
    );
  }
  if (client.auth_user_id) fail(`"${clientName}" already has a login.`);
  partnerClientId = client.id;
}

const appMetadata =
  role === "client"
    ? {
        role: "partner_client",
        partner_team_id: team.id,
        partner_client_id: partnerClientId,
      }
    : { role: "partner_editor", partner_team_id: team.id };

const { data: created, error: createErr } = await db.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  app_metadata: appMetadata,
});

if (createErr || !created?.user) {
  fail(`Could not create the login: ${createErr?.message ?? "unknown error"}`);
}
const authUserId = created.user.id;

if (role === "client") {
  const { data: bound, error: bindErr } = await db
    .from("edi_partner_clients")
    .update({ auth_user_id: authUserId })
    .eq("id", partnerClientId)
    .is("auth_user_id", null)
    .select("id, business_name")
    .maybeSingle();

  if (bindErr || !bound) {
    await db.auth.admin.deleteUser(authUserId).catch(() => {});
    fail(
      `Could not bind the login to the client: ${bindErr?.message ?? "already bound"}`,
    );
  }
  console.log(`✓ Client login created for ${bound.business_name} (${email}).`);
} else {
  const { error: accErr } = await db.from("edi_partner_accounts").insert({
    partner_team_id: team.id,
    auth_user_id: authUserId,
    email,
    display_name: displayName ?? null,
    role: "editor",
  });

  if (accErr) {
    await db.auth.admin.deleteUser(authUserId).catch(() => {});
    fail(`Could not link the editor account: ${accErr.message}`);
  }
  console.log(`✓ Editor login created for ${team.display_name} (${email}).`);
}

console.log(
  "  Share the password over a secure channel. It is not stored anywhere in this repo.",
);
