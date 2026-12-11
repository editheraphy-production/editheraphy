import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";
import {
  PARTNER_EDITOR_ROLE,
  PARTNER_CLIENT_ROLE,
} from "@/lib/partners-portal";

// Admin-only (gated by proxy.ts on /api/admin/*). Provisions a portal login:
//
//   role 'partner_editor'  → an editing-team member (Phase 4). Creates the auth
//                            user and links an edi_partner_accounts row.
//   role 'partner_client'  → a photographer client (Phase 6). Creates the auth
//                            user and binds it to an existing edi_partner_clients
//                            row. Binding happens here with the service role on
//                            purpose: RLS forbids editors from setting
//                            auth_user_id themselves, so a client login can only
//                            ever be attached by an admin.
//
// The password is supplied by the operator and is never generated, logged, or
// stored by this endpoint — only Supabase Auth's hashed credential persists.

const ProvisionSchema = z
  .object({
    role: z
      .enum([PARTNER_EDITOR_ROLE, PARTNER_CLIENT_ROLE])
      .default(PARTNER_EDITOR_ROLE),
    partnerTeamId: z.string().uuid(),
    partnerClientId: z.string().uuid().optional(),
    email: z.string().email(),
    displayName: z.string().trim().min(1).max(120).optional(),
    password: z.string().min(8, "Password must be at least 8 characters"),
  })
  .refine((v) => v.role !== PARTNER_CLIENT_ROLE || Boolean(v.partnerClientId), {
    message: "partnerClientId is required for a photographer client login",
    path: ["partnerClientId"],
  });

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ProvisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const { role, partnerTeamId, partnerClientId, email, displayName, password } =
    parsed.data;
  const db = createServiceClient();

  // Confirm the team exists before creating any auth user.
  const { data: team, error: teamErr } = await db
    .from("edi_partner_teams")
    .select("id, display_name")
    .eq("id", partnerTeamId)
    .maybeSingle();

  if (teamErr) {
    return NextResponse.json({ error: teamErr.message }, { status: 500 });
  }
  if (!team) {
    return NextResponse.json(
      { error: "Partner team not found" },
      { status: 404 },
    );
  }

  // For a client login, the target client row must exist AND belong to the named
  // team, and must not already have a login bound.
  if (role === PARTNER_CLIENT_ROLE) {
    const { data: client, error: clientErr } = await db
      .from("edi_partner_clients")
      .select("id, partner_team_id, auth_user_id")
      .eq("id", partnerClientId!)
      .maybeSingle();

    if (clientErr) {
      return NextResponse.json({ error: clientErr.message }, { status: 500 });
    }
    if (!client || client.partner_team_id !== partnerTeamId) {
      return NextResponse.json(
        { error: "Client not found for that partner team" },
        { status: 404 },
      );
    }
    if (client.auth_user_id) {
      return NextResponse.json(
        { error: "This client already has a login" },
        { status: 409 },
      );
    }
  }

  // Create the Supabase Auth user (email pre-confirmed — this is an issued login,
  // not a self-serve signup). app_metadata is server-controlled and cannot be
  // edited by the user client-side.
  const { data: created, error: createErr } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata:
      role === PARTNER_CLIENT_ROLE
        ? {
            role,
            partner_team_id: partnerTeamId,
            partner_client_id: partnerClientId,
          }
        : { role, partner_team_id: partnerTeamId },
  });

  if (createErr || !created?.user) {
    return NextResponse.json(
      { error: createErr?.message ?? "Could not create login" },
      { status: 400 },
    );
  }

  const authUserId = created.user.id;

  if (role === PARTNER_CLIENT_ROLE) {
    // Bind the login to the client row. Guarded on auth_user_id being null so a
    // concurrent provision can't overwrite an existing binding.
    const { data: bound, error: bindErr } = await db
      .from("edi_partner_clients")
      .update({ auth_user_id: authUserId })
      .eq("id", partnerClientId!)
      .is("auth_user_id", null)
      .select("id, business_name, contact_email, partner_team_id")
      .maybeSingle();

    if (bindErr || !bound) {
      await db.auth.admin.deleteUser(authUserId).catch(() => {});
      return NextResponse.json(
        { error: bindErr?.message ?? "Could not bind login to client" },
        { status: 409 },
      );
    }

    return NextResponse.json({ data: bound, error: null }, { status: 201 });
  }

  // Editor: link the account row. On failure, roll back the auth user so we never
  // leave an orphaned login with no account.
  const { data: account, error: accountErr } = await db
    .from("edi_partner_accounts")
    .insert({
      partner_team_id: partnerTeamId,
      auth_user_id: authUserId,
      email,
      display_name: displayName ?? null,
      role: "editor",
    })
    .select("id, partner_team_id, email, display_name, role, created_at")
    .single();

  if (accountErr) {
    await db.auth.admin.deleteUser(authUserId).catch(() => {});
    return NextResponse.json({ error: accountErr.message }, { status: 400 });
  }

  return NextResponse.json({ data: account, error: null }, { status: 201 });
}
