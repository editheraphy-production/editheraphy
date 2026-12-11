import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";

// Admin-only (gated by proxy.ts on /api/admin/*). Appends one credit-ledger row
// for a partner team.
//
// The ledger is append-only and its running balance is materialized per row, so
// balance_after_cents is computed HERE from the current latest row — never sent
// by the client. Reasons are restricted to the two an operator legitimately
// writes: 'referral_grant' and 'admin_adjustment'. 'ai_usage_debit' and
// 'client_free_tier' are system-generated once AI billing exists and must not be
// postable from an admin form.

const LedgerEntrySchema = z.object({
  reason: z.enum(["referral_grant", "admin_adjustment"]),
  deltaDollars: z
    .number({ message: "Enter an amount" })
    .refine((n) => n !== 0, "Amount cannot be zero")
    .refine((n) => Math.abs(n) <= 100_000, "Amount is out of range"),
  partnerClientId: z.string().uuid().nullish(),
  notes: z.string().trim().max(2000).optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  const { teamId } = await params;
  if (!z.string().uuid().safeParse(teamId).success) {
    return NextResponse.json({ error: "Invalid team id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = LedgerEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const { reason, deltaDollars, partnerClientId, notes } = parsed.data;
  const db = createServiceClient();

  const { data: team, error: teamErr } = await db
    .from("edi_partner_teams")
    .select("id")
    .eq("id", teamId)
    .maybeSingle();

  if (teamErr) {
    return NextResponse.json({ error: teamErr.message }, { status: 500 });
  }
  if (!team) {
    return NextResponse.json(
      { error: "Partner team not found" },
      { status: 404 },
    );
  }

  // A client, when named, must belong to this team.
  if (partnerClientId) {
    const { data: client } = await db
      .from("edi_partner_clients")
      .select("id, partner_team_id")
      .eq("id", partnerClientId)
      .maybeSingle();
    if (!client || client.partner_team_id !== teamId) {
      return NextResponse.json(
        { error: "Client not found for that team" },
        { status: 404 },
      );
    }
  }

  const { data: last, error: lastErr } = await db
    .from("edi_partner_credit_ledger")
    .select("balance_after_cents")
    .eq("partner_team_id", teamId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastErr) {
    return NextResponse.json({ error: lastErr.message }, { status: 500 });
  }

  const deltaCents = Math.round(deltaDollars * 100);
  const balanceAfter = (last?.balance_after_cents ?? 0) + deltaCents;

  if (balanceAfter < 0) {
    return NextResponse.json(
      { error: "That adjustment would take the balance below zero" },
      { status: 400 },
    );
  }

  const { data, error } = await db
    .from("edi_partner_credit_ledger")
    .insert({
      partner_team_id: teamId,
      partner_client_id: partnerClientId ?? null,
      delta_cents: deltaCents,
      reason,
      balance_after_cents: balanceAfter,
      notes: notes || null,
    })
    .select("id, delta_cents, reason, balance_after_cents, created_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data, error: null }, { status: 201 });
}
