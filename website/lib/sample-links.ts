export const ATTRIBUTION_KEYS = [
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid",
];

// Explicit destinations (including a deliberate match request) take precedence.
export function sampleJourneyHref(href: string, current: Pick<URLSearchParams, "getAll">) {
  const url = new URL(href, "https://example.invalid");
  if (url.pathname !== "/" && !/^\/(samples\/request|editors|portfolio|pricing|blog|about|services)(\/|$)/.test(url.pathname)) return href;
  for (const key of ["team", ...ATTRIBUTION_KEYS]) {
    if (url.searchParams.has(key)) continue;
    for (const value of current.getAll(key)) url.searchParams.append(key, value);
  }
  return url.pathname + url.search + url.hash;
}
