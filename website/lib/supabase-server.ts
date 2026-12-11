import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Server Supabase client for Server Components, Route Handlers and Server
 * Actions — reads the session cookie proxy.ts keeps fresh, so queries run AS
 * the signed-in user and under RLS.
 *
 * Mirrors @tbc/auth/server but with the placeholder fallback the rest of this
 * app uses: the shared helper throws on missing env, which would turn a
 * misconfigured deploy into a 500 on /signin instead of an ordinary
 * "not signed in". Same reason lib/supabase.ts carries placeholders.
 */
export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://placeholder.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "placeholder-anon-key",
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Safe to ignore in a Server Component — middleware refreshes.
          }
        },
      },
    },
  );
}

/**
 * The signed-in user, or null — never throws. Use this anywhere a missing or
 * unreachable Supabase should read as "signed out" rather than crash the page.
 */
export async function getSessionUser() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase.auth.getUser();
    return data.user;
  } catch {
    return null;
  }
}

/**
 * Service-role client — full DB access, bypasses RLS.
 * Server-only: never import in "use client" components.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing Supabase env vars");
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
