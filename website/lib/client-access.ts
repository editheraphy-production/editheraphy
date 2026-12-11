import "server-only";
import type { createServiceClient } from "@/lib/supabase-server";
import { PARTNER_CLIENT_ROLE } from "@/lib/partners-portal";
import { SITE_URL } from "@/lib/site-url";

type Db = ReturnType<typeof createServiceClient>;

// Gives a matched photographer portal access without the operator issuing a
// password. Uses Supabase's admin generateLink to create (or find) the auth
// user and mint a one-time token; the email itself is sent by us via Resend
// and lands on /auth/confirm, which verifies the token server-side and sets
// the session cookie. No Supabase SMTP or redirect allow-list change needed.
//
// auth.users is SHARED across every TBC app, so this never overwrites another
// app's role: an account that already carries a different app_metadata.role,
// or is an Editheraphy studio editor, is reported as a conflict for the
// operator to resolve by hand.

export type PortalAccessResult =
  | { ok: true; loginUrl: string; userId: string }
  | { ok: false; reason: "conflict" | "error"; detail: string };

export async function grantClientPortalAccess(
  db: Db,
  args: { email: string; clientId: string; teamId: string },
): Promise<PortalAccessResult> {
  const email = args.email.trim().toLowerCase();

  let link = await db.auth.admin.generateLink({
    type: "invite",
    email,
    options: { data: { app: "editheraphy" } },
  });
  if (link.error) {
    // Already registered (possibly via another TBC app) → magic link instead.
    link = await db.auth.admin.generateLink({ type: "magiclink", email });
  }
  if (link.error || !link.data?.user || !link.data.properties?.hashed_token) {
    return {
      ok: false,
      reason: "error",
      detail: link.error?.message ?? "Could not create sign-in link",
    };
  }

  const user = link.data.user;
  const existingRole = user.app_metadata?.role as string | undefined;
  if (existingRole && existingRole !== PARTNER_CLIENT_ROLE) {
    return {
      ok: false,
      reason: "conflict",
      detail: `Account already has role "${existingRole}"`,
    };
  }

  const [{ data: editor }, { data: boundElsewhere }] = await Promise.all([
    db
      .from("edi_partner_accounts")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle(),
    db
      .from("edi_partner_clients")
      .select("id")
      .eq("auth_user_id", user.id)
      .neq("id", args.clientId)
      .maybeSingle(),
  ]);
  if (editor) {
    return {
      ok: false,
      reason: "conflict",
      detail: "Email belongs to a studio editor",
    };
  }
  if (boundElsewhere) {
    return {
      ok: false,
      reason: "conflict",
      detail: "Login is already bound to another client record",
    };
  }

  // Bind the login to the client row (only if unbound or already this user).
  const { data: client } = await db
    .from("edi_partner_clients")
    .select("auth_user_id")
    .eq("id", args.clientId)
    .maybeSingle();
  if (client?.auth_user_id && client.auth_user_id !== user.id) {
    return {
      ok: false,
      reason: "conflict",
      detail: "Client record is bound to a different login",
    };
  }
  if (!client?.auth_user_id) {
    const { error } = await db
      .from("edi_partner_clients")
      .update({ auth_user_id: user.id })
      .eq("id", args.clientId)
      .is("auth_user_id", null);
    if (error) return { ok: false, reason: "error", detail: error.message };
  }

  const { error: metaErr } = await db.auth.admin.updateUserById(user.id, {
    app_metadata: {
      role: PARTNER_CLIENT_ROLE,
      partner_team_id: args.teamId,
      partner_client_id: args.clientId,
    },
  });
  if (metaErr) return { ok: false, reason: "error", detail: metaErr.message };

  const type =
    link.data.properties.verification_type === "invite"
      ? "invite"
      : "magiclink";
  const params = new URLSearchParams({
    token_hash: link.data.properties.hashed_token,
    type,
    next: "/client-portal",
  });
  return {
    ok: true,
    userId: user.id,
    loginUrl: `${SITE_URL}/auth/confirm?${params.toString()}`,
  };
}

// Keeps an already-bound login's claims in step with a (re)match. Never touches
// an account whose role belongs to something else.
export async function syncClientClaims(
  db: Db,
  args: { authUserId: string; clientId: string; teamId: string },
): Promise<void> {
  const { data } = await db.auth.admin.getUserById(args.authUserId);
  const role = data.user?.app_metadata?.role as string | undefined;
  if (!data.user || (role && role !== PARTNER_CLIENT_ROLE)) return;
  await db.auth.admin.updateUserById(args.authUserId, {
    app_metadata: {
      role: PARTNER_CLIENT_ROLE,
      partner_team_id: args.teamId,
      partner_client_id: args.clientId,
    },
  });
}
