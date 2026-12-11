import type { User } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase-server";
import { isAdminGoogleUser, isGoogleAuthMode } from "@/lib/admin-auth";

export type AccountRole =
  | "admin"
  | "reviewer"
  | "editor"
  | "editor_pending"
  | "photographer"
  | "customer"
  | "unknown";

export type AccountContext = {
  role: AccountRole;
  /** Where this person belongs after signing in. Always app-relative. */
  redirectTo: string;
  partnerTeamId: string | null;
  partnerClientId: string | null;
};

const LANDING: Record<AccountRole, string> = {
  admin: "/admin",
  reviewer: "/admin/applications",
  editor: "/partners/dashboard",
  editor_pending: "/join/pending",
  photographer: "/client-portal",
  customer: "/account",
  unknown: "/join",
};

function context(
  role: AccountRole,
  extra: Partial<AccountContext> = {},
): AccountContext {
  return {
    role,
    redirectTo: LANDING[role],
    partnerTeamId: null,
    partnerClientId: null,
    ...extra,
  };
}

/**
 * The single source of truth for "who is this and where do they belong".
 * Server-only — reads with the service client because it deliberately looks
 * across tables the caller may not yet have RLS access to (an editor whose
 * application is still pending can read none of them).
 *
 * First match wins, so the order is the security order: admin is checked
 * before anything a self-registered user could create for themselves.
 */
export async function resolveAccountContext(
  user: User | null,
): Promise<AccountContext> {
  if (!user) return context("unknown");

  // 1 — the operator. Requires a verified Google identity, never just an
  // email string; see isAdminGoogleUser.
  if (isGoogleAuthMode() && isAdminGoogleUser(user)) return context("admin");

  // A misconfigured deploy should read as "we don't know you", not a 500.
  let db;
  try {
    db = createServiceClient();
  } catch {
    return context("unknown");
  }

  if (user.email_confirmed_at) {
    const { data: staff } = await db.from("edi_staff_accounts").select("role").eq("user_id", user.id).maybeSingle();
    if (staff?.role === "admin" || staff?.role === "reviewer") return context(staff.role);
  }

  // 2 — a provisioned editor on a partner team.
  const { data: editor } = await db
    .from("edi_partner_accounts")
    .select("partner_team_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (editor) {
    return context("editor", { partnerTeamId: editor.partner_team_id });
  }

  // An unbound approved membership can only be claimed with the
  // confirmed address on the application.
  const email = user.email?.trim().toLowerCase();
  if (email && user.email_confirmed_at) {
    const { data: pendingSetup } = await db.from("edi_partner_accounts").select("id")
      .eq("email", email).is("auth_user_id", null).not("setup_passcode_hash", "is", null).maybeSingle();
    if (pendingSetup) return context("editor_pending", { redirectTo: "/activate-studio" });

    const { data: approved } = await db
      .from("edi_partner_accounts")
      .update({ auth_user_id: user.id })
      .eq("email", email)
      .is("auth_user_id", null)
      .is("setup_passcode_hash", null)
      .select("partner_team_id")
      .maybeSingle();
    if (approved) return context("editor", { partnerTeamId: approved.partner_team_id });
    const { data: bound } = await db
      .from("edi_partner_accounts")
      .select("partner_team_id")
      .eq("email", email)
      .eq("auth_user_id", user.id)
      .maybeSingle();
    if (bound) return context("editor", { partnerTeamId: bound.partner_team_id });
  }

  // 3 — an editor application that hasn't been approved. Matched on email as
  // well as user id: the applicant may have applied before ever signing in, so
  // there is no auth_user_id on the row yet. Without this rung they'd fall
  // through to "unknown" and be told to sign up again.
  if (user.email && user.email_confirmed_at) {
    const { data: application } = await db
      .from("edi_partner_applications")
      .select("id, status")
      .eq("email", user.email)
      .in("status", ["pending", "rejected"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (application) {
      // Bind the row to this user so later lookups don't depend on the email
      // string staying stable. Best-effort: failing here must not block sign-in.
      await db
        .from("edi_partner_applications")
        .update({ auth_user_id: user.id })
        .eq("id", application.id)
        .is("auth_user_id", null);

      return context("editor_pending");
    }
  }

  // 4 — a photographer with a client-portal row.
  const { data: photographer } = await db
    .from("edi_partner_clients")
    .select("id, partner_team_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (photographer) {
    return context("photographer", {
      partnerClientId: photographer.id,
      partnerTeamId: photographer.partner_team_id,
    });
  }

  // 5 — a retail customer.
  const { data: customer } = await db
    .from("edi_clients")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (customer) return context("customer");

  // Email/password accounts without a role were created by photographer signup.
  // The setup route still checks the session before a profile can be created.
  if (user.email_confirmed_at && user.app_metadata.provider === "email") {
    return context("unknown", { redirectTo: "/join/photographer" });
  }
  return context("unknown");
}
