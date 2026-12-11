import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createEditorSession, deriveSessionToken, editorAdminPassword,
  EDITOR_SESSION_COOKIE, EDITOR_SESSION_SECONDS, safeEqual,
} from "@/lib/adminAuth";
import { isGoogleAuthMode } from "@/lib/admin-auth";

const AuthSchema = z.object({
  username: z.enum(["admin", "editor"]).default("admin"),
  password: z.string().min(1).max(1024),
});

export async function POST(req: Request) {
  const parsed = AuthSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { username, password } = parsed.data;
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
