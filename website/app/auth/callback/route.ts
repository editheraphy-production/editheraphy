import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";
import { SITE_URL, safeNextPath } from "@/lib/site-url";

// Google returns here with a one-time code. Exchanging it for a session must
// happen server-side so the session lands in cookies — that exchange is the
// whole reason this app moved off the localStorage-only Supabase client.
//
// This route is editheraphy's own and is reached only because
// editheraphy.thebraincord.com/auth/callback is on the shared Supabase
// project's Redirect URLs allow-list. Every other TBC app has its own entry
// and its own callback; the allow-list is what keeps them from landing on
// each other. See docs/platform/supabase-oauth-redirects.md.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(`${SITE_URL}/signin?error=auth`);
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${SITE_URL}/signin?error=auth`);
  }

  const account = await resolveAccountContext(data.user);
  return NextResponse.redirect(`${SITE_URL}${next ?? account.redirectTo}`);
}
