import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAccountContext } from "@/lib/account-context";
import { getSessionUser, createServiceClient } from "@/lib/supabase-server";

// Photographer self-registration. No approval step — as soon as the row
// exists, resolveAccountContext routes them to /client-portal.
//
// partner_team_id is left null on purpose: they belong to no editing team
// until an operator matches them with one. The client portal shows a matching
// state meanwhile; auto-assigning would hand a stranger's work to a studio
// neither side agreed to.
const JoinSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = JoinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  if (!user.email || !user.email_confirmed_at) {
    return NextResponse.json({ error: "Verify your email first." }, { status: 403 });
  }

  try {
    const account = await resolveAccountContext(user);
    if (account.role !== "unknown" && account.role !== "customer") {
      return NextResponse.json({ ok: true, redirectTo: account.redirectTo });
    }

    const db = createServiceClient();
    const { error } = await db.from("edi_partner_clients").insert({
      business_name: parsed.data.businessName,
      contact_email: user.email,
      auth_user_id: user.id,
      partner_team_id: null,
    });
    if (error) {
      if (error.code !== "23505") throw error;
      // A concurrent registration may have won the unique auth_user_id insert.
      const { data: existing } = await db.from("edi_partner_clients")
        .select("id")
        .eq("auth_user_id", user.id)
        .maybeSingle();
      if (!existing) throw error;
    }
  } catch (error) {
    console.error("[join/photographer] registration failed:", error);
    return NextResponse.json(
      { error: "Could not finish setting up your account. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, redirectTo: "/client-portal" });
}
