import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createEditorSession, deriveSessionToken, editorAdminPassword,
  EDITOR_SESSION_COOKIE, EDITOR_SESSION_SECONDS, safeEqual,
} from "@/lib/adminAuth";
import { namedStaff, staffDestination } from "@/lib/admin-access";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { isGoogleAuthMode } from "@/lib/admin-auth";

const AuthSchema = z.object({
  username: z.enum(["admin", "editor", "staff"]).default("admin"),
  email: z.email().max(254).optional(),
  password: z.string().min(1).max(1024),
});

export async function POST(req: Request) {
  const parsed = AuthSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { username, password } = parsed.data;
  if (username === "staff") {
    if (!parsed.data.email) return NextResponse.json({ error: "Enter your staff email." }, { status: 400 });
    const db = await createServerSupabaseClient();
    const { data, error } = await db.auth.signInWithPassword({ email: parsed.data.email, password });
    if (error || !data.user) {
      return NextResponse.json({ error: "Incorrect credentials" }, { status: error?.status === 429 ? 429 : 401 });
    }
    const actor = await namedStaff(db, data.user);
    if (!actor) {
      await db.auth.signOut({ scope: "local" });
      return NextResponse.json({ error: "Staff access required" }, { status: 403 });
    }
    const response = NextResponse.json({ redirectTo: staffDestination(actor.role) });
    response.cookies.delete("admin_session");
    response.cookies.delete(EDITOR_SESSION_COOKIE);
    return response;
  }
  const isEditor = username === "editor";
  const configured = isEditor
    ? editorAdminPassword()
    : isGoogleAuthMode() ? undefined : process.env.ADMIN_PASSWORD;
  if (!configured || !safeEqual(password, configured)) {
    return NextResponse.json({ error: "Incorrect credentials" }, { status: 401 });
  }

  const res = NextResponse.json({
    redirectTo: isEditor ? "/admin/applications" : "/admin",
  });
  res.cookies.delete(isEditor ? "admin_session" : EDITOR_SESSION_COOKIE);
  res.cookies.set(
    isEditor ? EDITOR_SESSION_COOKIE : "admin_session",
    isEditor ? createEditorSession(configured) : deriveSessionToken(configured),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: isEditor ? EDITOR_SESSION_SECONDS : 60 * 60 * 24 * 7,
    },
  );
  return res;
}
