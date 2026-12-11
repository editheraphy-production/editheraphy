import { NextResponse } from "next/server";
import { z } from "zod";
import { deriveSessionToken, safeEqual } from "@/lib/adminAuth";
import { isGoogleAuthMode } from "@/lib/admin-auth";

const AuthSchema = z.object({ password: z.string().min(1) });

export async function POST(req: Request) {
  // In Google mode this endpoint is dead weight — the cookie it issues is
  // ignored by proxy.ts — so take the credential-checking surface offline
  // rather than leaving it answering requests.
  if (isGoogleAuthMode()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = AuthSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || !safeEqual(parsed.data.password, adminPassword)) {
    return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set("admin_session", deriveSessionToken(adminPassword), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return res;
}
