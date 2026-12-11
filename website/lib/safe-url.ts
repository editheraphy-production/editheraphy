/**
 * Zod's .url() accepts ANY parseable URL scheme — `javascript:`,
 * `data:` and `vbscript:` all pass `z.string().url()` (verified against
 * zod 4.3.6). Rendering such a value into an href gives an attacker script
 * execution on our origin the moment someone clicks it.
 *
 * Use isHttpUrl in a Zod .refine() so hostile values never reach the database,
 * and safeHref at render time so rows stored before that guard existed — or
 * written through any other path — still can't fire.
 */
export function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * The URL if it is safe to put in an href, otherwise null so the caller can
 * render plain text instead of a live link.
 */
export function safeHref(value: string | null | undefined): string | null {
  if (!value) return null;
  return isHttpUrl(value) ? value : null;
}
