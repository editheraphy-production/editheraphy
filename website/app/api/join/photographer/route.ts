import { NextResponse } from "next/server";
import { z } from "zod";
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

  const db = createServiceClient();

  // Already registered? Idempotent — a double submit or a back-button retry
  // should land them in the portal, not on an error.
  const { data: existing } = await db
    .from("edi_partner_clients")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ ok: true, redirectTo: "/client-portal" });
  }

  const { error } = await db.from("edi_partner_clients").insert({
    business_name: parsed.data.businessName,
    contact_email: user.email ?? null,
    auth_user_id: user.id,
    partner_team_id: null,
  });

  if (error) {
    console.error("[join/photographer] insert failed:", error);
    return NextResponse.json(
      { error: "Could not finish setting up your account." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, redirectTo: "/client-portal" });
}
