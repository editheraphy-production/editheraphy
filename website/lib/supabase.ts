import { createBrowserClient } from "@supabase/ssr";

// Browser Supabase client. Sessions live in COOKIES, not localStorage, so
// proxy.ts and server components can read them — that is what makes Google
// OAuth (which exchanges its code server-side) and middleware route guards
// possible at all. Mirrors @tbc/auth/client, which tbc-website, pickmyflights,
// photoforge-ai and tbc-academy already use; inlined here only so the
// placeholder fallback below can survive.
//
// Placeholder values allow static prerender when env vars are unset (CI):
// @tbc/auth's helper throws instead, which would break `next build` on any
// branch where the Supabase secrets aren't present.
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://placeholder.supabase.co",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "placeholder-anon-key",
);
