import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient, createServiceClient } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";

const credentials = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,69}$/),
  password: z.string().min(1).max(1024),
});

export async function POST(request: Request) {
  const parsed = credentials.safeParse(await request.json().catch(() => null));
  const invalid = () => NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  if (!parsed.success) return invalid();

  const { data, error } = await createServiceClient()
    .from("edi_partner_accounts")
    .select("email")
    .eq("username", parsed.data.username)
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Studio sign-in is unavailable." }, { status: 503 });
  if (!data) return invalid();

  const supabase = await createServerSupabaseClient();
  const result = await supabase.auth.signInWithPassword({
    email: data.email,
    password: parsed.data.password,
  });
  if (result.error?.status === 429) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }
  if (!result.data.user || result.error) return invalid();

  const account = await resolveAccountContext(result.data.user);
  if (account.role !== "editor") {
    await supabase.auth.signOut({ scope: "local" });
    return invalid();
  }
  return NextResponse.json({ redirectTo: account.redirectTo });
}
