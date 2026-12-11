import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { getAdminActor } from "@/lib/admin-session";
import { EDITOR_SESSION_COOKIE } from "@/lib/adminAuth";

// zod-api: exempt (GET, no request body — just clears the admin session cookie)
export async function GET(request: Request) {
  const actor = await getAdminActor();
  if (actor?.userId) {
    const db = await createServerSupabaseClient();
    const { error } = await db.auth.signOut({ scope: "local" });
    if (error) return NextResponse.json({ error: "Could not sign out. Try again." }, { status: 502 });
  }
  const res = NextResponse.redirect(new URL("/admin/login", request.url));
  res.cookies.delete("admin_session");
  res.cookies.delete(EDITOR_SESSION_COOKIE);
  return res;
}
