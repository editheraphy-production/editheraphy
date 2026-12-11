import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase-server";
import {
  notifyNewAiRequest,
  notifyInvoiceRequest,
} from "@/lib/email/partner-notify";

// Sends the notification email for a row the caller just inserted from the
// partner dashboard or client portal.
//
// Why a separate endpoint: those inserts happen directly from the browser under
// the user's own Supabase session (that is what makes the Phase 1 RLS the real
// security boundary), so there is no server hook to send mail from. This route
// re-reads the row USING THE CALLER'S OWN TOKEN — if RLS won't return the row to
// them, no email is sent. That makes "can I trigger an email about this row?"
// exactly equivalent to "can I see this row?".
//
// Fire-and-forget from the client: the row is already committed, so a failure
// here must never surface as a failed submission.

const NotifySchema = z.object({
  kind: z.enum(["ai_request", "invoice_request"]),
  id: z.string().uuid(),
});

// Rows older than this are not notifiable — stops an authenticated user from
// replaying old rows to generate mail.
const MAX_ROW_AGE_MS = 10 * 60 * 1000;

function userScopedClient(accessToken: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("Missing Supabase env vars");
  return createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = NotifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }
  const { kind, id } = parsed.data;

  let asUser;
  try {
    asUser = userScopedClient(token);
  } catch {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  const { data: authData } = await asUser.auth.getUser();
  if (!authData?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const callerEmail = authData.user.email ?? null;

  const db = createServiceClient();

  if (kind === "ai_request") {
    // RLS read — proves the caller owns this request.
    const { data: row } = await asUser
      .from("edi_partner_ai_requests")
      .select(
        "id, partner_team_id, partner_client_id, drive_link, requested_edit_types, custom_instructions, submitted_by, created_at",
      )
      .eq("id", id)
      .maybeSingle();

    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
    // RLS proves team visibility; this second check proves action ownership.
    // A teammate may read the row but must not replay another user's notification.
    if (row.submitted_by !== authData.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (Date.now() - new Date(row.created_at).getTime() > MAX_ROW_AGE_MS) {
      return NextResponse.json({ ok: true, skipped: "stale" });
    }

    const [teamRes, clientRes, accountsRes] = await Promise.all([
      db
        .from("edi_partner_teams")
        .select("display_name")
        .eq("id", row.partner_team_id)
        .maybeSingle(),
      row.partner_client_id
        ? db
            .from("edi_partner_clients")
            .select("code_name")
            .eq("id", row.partner_client_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      db
        .from("edi_partner_accounts")
        .select("email")
        .eq("partner_team_id", row.partner_team_id),
    ]);

    const submittedByClient =
      authData.user.app_metadata?.role === "partner_client";

    await notifyNewAiRequest({
      teamName: teamRes.data?.display_name ?? "Partner studio",
      teamEmails: (accountsRes.data ?? []).map((a) => a.email).filter(Boolean),
      // Studios are addressed here — they only ever get the client's code.
      clientName: clientRes.data?.code_name ?? null,
      driveLink: row.drive_link,
      editTypes: row.requested_edit_types ?? [],
      instructions: row.custom_instructions,
      submittedByClient,
    });

    return NextResponse.json({ ok: true });
  }

  // invoice_request
  const { data: row } = await asUser
    .from("edi_invoice_requests")
    .select(
      "id, partner_team_id, requested_by, services_summary, amount_estimate_cents, notes, created_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (row.requested_by !== authData.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (Date.now() - new Date(row.created_at).getTime() > MAX_ROW_AGE_MS) {
    return NextResponse.json({ ok: true, skipped: "stale" });
  }

  const { data: team } = await db
    .from("edi_partner_teams")
    .select("display_name")
    .eq("id", row.partner_team_id)
    .maybeSingle();

  await notifyInvoiceRequest({
    teamName: team?.display_name ?? "Partner studio",
    requestedByEmail: callerEmail,
    servicesSummary: row.services_summary,
    amountEstimateCents: row.amount_estimate_cents,
    notes: row.notes,
  });

  return NextResponse.json({ ok: true });
}
