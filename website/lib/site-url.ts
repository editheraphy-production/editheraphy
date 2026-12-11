/**
 * The canonical origin for this app, used to build every OAuth redirect.
 *
 * WHY NOT window.location.origin / request origin: the whole TBC estate shares
 * ONE Supabase project, and Supabase validates the `redirectTo` it is handed
 * against that project's Redirect URLs allow-list. A redirectTo that isn't on
 * the list is silently discarded and GoTrue falls back to the project's Site
 * URL — which is a different app. That is exactly how "I signed into app X and
 * landed on app Y" happens. thebraincord.in also resolves to this same
 * deployment, so an origin-derived redirect can be a host that was never
 * allow-listed. Always send the canonical, allow-listed origin.
 *
 * See docs/platform/supabase-oauth-redirects.md for the allow-list itself.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://editheraphy.thebraincord.com";

/**
 * Narrows an untrusted ?next= value to an in-app absolute path.
 * Anything else — a full URL, a protocol-relative //evil.com, a control
 * character — is rejected, so the callback can never be turned into an open
 * redirect for a domain we don't own.
 */
export function safeNextPath(value: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  if (/[\x00-\x1f\\]/.test(value)) return null;
  return value;
}
