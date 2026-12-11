import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";
import { SITE_URL, safeNextPath } from "@/lib/site-url";

// One-click sign-in links Editheraphy emails itself (portal invites after a
// sample is approved). The token is verified server-side so the session lands
// in cookies, exactly like the Google callback next door.
const ConfirmSchema = z.object({
  token_hash: z.string().min(10).max(512),
  type: z.enum(["invite", "magiclink", "email"]),
  next: z.string().max(300).nullable(),
});

function confirmationRedirect(path: string) {
  const response = NextResponse.redirect(new URL(path, SITE_URL));
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = ConfirmSchema.safeParse({
    token_hash: searchParams.get("token_hash"),
    type: searchParams.get("type"),
    next: searchParams.get("next"),
  });
  if (!parsed.success) {
    return confirmationRedirect("/signin?error=link");
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: parsed.data.token_hash,
    type: parsed.data.type,
  });
  if (error || !data.user) {
    // Expired or already used — the sample page offers a fresh link.
    return confirmationRedirect(parsed.data.type === "email" ? "/verify-email?error=link" : "/signin?error=link");
  }

  const account = await resolveAccountContext(data.user);
  const next = parsed.data.type === "email" && account.role === "unknown"
    ? "/join/photographer" : safeNextPath(parsed.data.next);
  return confirmationRedirect(next ?? account.redirectTo);
}
