import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { deriveSessionToken, EDITOR_SESSION_COOKIE, hasEditorSession, safeEqual } from "@/lib/adminAuth";
import { isAdminGoogleUser, isGoogleAuthMode } from "@/lib/admin-auth";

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
  if (!url || !anonKey) return { response, user: null };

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
  return { response, user: data.user };
}

function redirectToSignIn(request: NextRequest, pathname: string) {
  const signIn = new URL("/signin", request.url);
  signIn.searchParams.set("next", pathname);
  return NextResponse.redirect(signIn);
}

/** Legacy shared-password admin gate. Removed once Google is verified live. */
function passwordGate(request: NextRequest, isApi: boolean) {
  const cookie = request.cookies.get("admin_session")?.value;
  const password = process.env.ADMIN_PASSWORD;

  const valid =
    password &&
    cookie !== undefined &&
    safeEqual(cookie, deriveSessionToken(password));

  if (valid) return null;
  return isApi
    ? NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    : NextResponse.redirect(new URL("/admin/login", request.url));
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

  if ((isAdminUi || isAdminApi) &&
      hasEditorSession(request.cookies.get(EDITOR_SESSION_COOKIE)?.value)) {
    const canReview = pathname === "/admin/applications" ||
      /^\/api\/admin\/applications\/[^/]+$/.test(pathname);
    if (canReview || pathname === "/api/admin/logout") {
      return NextResponse.next({ request });
    }
    return isAdminApi
      ? NextResponse.json({ error: "Forbidden" }, { status: 403 })
      : NextResponse.redirect(new URL("/admin/applications", request.url));
  }

  // Legacy admin: no Supabase session involved at all.
  if ((isAdminUi || isAdminApi) && !isGoogleAuthMode()) {
    return passwordGate(request, isAdminApi) ?? NextResponse.next({ request });
  }

  // Everything left here is cookie-session territory.
  const { response, user } = await refreshSession(request);

  if (isAdminUi || isAdminApi) {
    if (isAdminGoogleUser(user)) return response;
    return isAdminApi
      ? NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      : NextResponse.redirect(new URL("/admin/login", request.url));
  }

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
