import type { User } from "@supabase/supabase-js";

/**
 * Toggles /admin between the legacy shared-password gate and Google OAuth.
 * Defaults to password so an unset or misconfigured env can never lock the
 * operator out of their own admin — flip ADMIN_AUTH_MODE=google only once a
 * Google sign-in has been verified end to end. Same pattern tbc-website uses.
 */
export function isGoogleAuthMode(): boolean {
  return process.env.ADMIN_AUTH_MODE === "google";
}

/**
 * The single Google account allowed into /admin. No default: an unset value
 * means nobody passes, which is the safe direction to fail.
 */
export function adminGoogleEmail(): string | null {
  return process.env.ADMIN_GOOGLE_EMAIL?.trim().toLowerCase() || null;
}

/**
 * True only for the one operator account, and only when the session really
 * came from Google.
 *
 * Deliberately does NOT trust `user.email`: that is just a string column on
 * the Supabase user record, not proof of anything. Because this app also
 * offers email+password sign-in, someone could otherwise register a password
 * account claiming the operator's address and walk into /admin. The check
 * therefore reads the Google identity's OWN verified email, exactly as
 * tbc-website's require-admin does after that lesson was learned there.
 */
export function isAdminGoogleUser(user: User | null): boolean {
  if (!user) return false;

  const allowed = adminGoogleEmail();
  if (!allowed) return false;

  const google = user.identities?.find((i) => i.provider === "google");
  if (!google) return false;

  const identityEmail = (
    google.identity_data?.email as string | undefined
  )?.toLowerCase();

  return (
    Boolean(user.email_confirmed_at) &&
    Boolean(google.identity_data?.email_verified) &&
    identityEmail === allowed
  );
}
