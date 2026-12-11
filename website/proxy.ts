import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { legacyStaff, namedStaff, reviewerPath, staffDestination } from "@/lib/admin-access";

// Routes that must stay reachable while signed out, or the admin gate would
// lock out the very endpoints that let someone in.
//
// /api/admin/auth belongs here and was missing before this change: it is the
// endpoint that ISSUES the admin_session cookie, but it sits under
// /api/admin/* and so was rejected with 401 for want of the cookie it hands
// out. That deadlock made the password login unable to succeed with any
// password at all.
const PUBLIC_ADMIN_PATHS = new Set([
  "/admin/login",
  "/api/admin/auth",
  "/auth/callback",
]);

// Portals that require a signed-in Supabase session. The per-role check still
// happens in the page shells, and RLS is the real gate on the data; this stops
// an unauthenticated visitor rendering the shell at all, which the old
// client-side useEffect guard could not do.
const SESSION_REQUIRED_PREFIXES = ["/partners/dashboard", "/client-portal"];

// Retired login routes that now just redirect to /signin. They sit under a
// guarded prefix, so without this they'd be gated into a ?next= pointing back
// at a redirect.
const LEGACY_LOGIN_PATHS = new Set([
  "/partners/login",
  "/client-portal/login",
  "/account/login",
]);

/**
 * Refreshes the Supabase session cookie and returns the current user.
 * Inlined rather than calling @tbc/auth/middleware so the response object
 * stays under this file's control for the redirect branches below.
 */
async function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // Missing env must not throw inside middleware — that would 500 every
  // guarded request instead of showing a login page. Fail closed: no user.
  if (!url || !anonKey) return { response, user: null, supabase: null };

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  return { response, user: data.user, supabase };
}

function redirectToSignIn(request: NextRequest, pathname: string) {
  const signIn = new URL("/signin", request.url);
  signIn.searchParams.set("next", pathname);
  return NextResponse.redirect(signIn);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_ADMIN_PATHS.has(pathname)) {
    // Still refresh the session cookie on the OAuth callback so the freshly
    // exchanged session is present for the route handler.
    if (pathname === "/auth/callback") {
      const { response } = await refreshSession(request);
      return response;
    }
    return NextResponse.next({ request });
  }

  const isAdminUi = pathname.startsWith("/admin");
  const isAdminApi = pathname.startsWith("/api/admin");
  const needsSession =
    !LEGACY_LOGIN_PATHS.has(pathname) &&
    SESSION_REQUIRED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (isAdminUi || isAdminApi) {
    const legacy = legacyStaff((name) => request.cookies.get(name)?.value);
    const session = legacy ? null : await refreshSession(request);
    const response = session?.response ?? NextResponse.next({ request });
    const actor = legacy ?? (session?.supabase ? await namedStaff(session.supabase, session.user) : null);
    if (actor?.role === "admin" || (actor?.role === "reviewer" && reviewerPath(pathname))) return response;

    const denied = isAdminApi
      ? NextResponse.json({ error: actor ? "Forbidden" : "Unauthorized", ...(actor ? {} : { loginUrl: "/admin/login" }) }, { status: actor ? 403 : 401 })
      : NextResponse.redirect(new URL(actor ? staffDestination(actor.role) : "/admin/login", request.url));
    for (const cookie of response.cookies.getAll()) denied.cookies.set(cookie);
    return denied;
  }

  const { response, user } = await refreshSession(request);
  if (needsSession && !user) return redirectToSignIn(request, pathname);

  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/auth/callback",
    "/partners/dashboard/:path*",
    "/client-portal/:path*",
  ],
};
