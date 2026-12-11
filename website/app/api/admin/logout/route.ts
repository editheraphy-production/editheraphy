import { NextResponse } from "next/server";
import { EDITOR_SESSION_COOKIE } from "@/lib/adminAuth";

// zod-api: exempt (GET, no request body — just clears the admin session cookie)
export async function GET() {
  const res = NextResponse.redirect(
    new URL(
      "/admin/login",
      process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    ),
  );
  res.cookies.delete("admin_session");
  res.cookies.delete(EDITOR_SESSION_COOKIE);
  return res;
}
