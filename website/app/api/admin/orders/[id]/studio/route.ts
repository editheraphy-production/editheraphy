import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";
import { teamEditorEmails } from "@/lib/portal-session";
import { notifyTeamOrderPaid } from "@/lib/email/sample-notify";
import { itemsSummary, orderRef } from "@/lib/studio-orders";

// Admin-only (proxy.ts gates /api/admin/*). Assign / re-route / unassign the
// studio editing an order — e.g. backup coverage when the usual studio is out,
// or routing a guest order that didn't auto-match.
const Schema = z.object({ teamId: z.string().uuid().nullable() });

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { teamId } = parsed.data;

  const db = createServiceClient();
  const { data: order } = await db
    .from("edi_orders")
    .select(
      "id, status, client_email, rush_delivery, evening_window, partner_client_id, edi_order_items(service_type, quantity)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Keep the client link only if that client belongs to the new studio, so a
  // backup studio still sees the client's code (never their identity).
  let partnerClientId: string | null = null;
  let clientCode: string | null = null;
  if (teamId) {
    const { data: client } = await db
      .from("edi_partner_clients")
      .select("id, code_name")
      .ilike(
        "contact_email",
        (order.client_email as string).replace(/[%_\\]/g, "\\$&"),
      )
      .limit(1)
      .maybeSingle();
    if (client) {
      partnerClientId = client.id as string;
      clientCode = client.code_name as string;
    }
  }

  const { error } = await db
    .from("edi_orders")
    .update({
      assigned_team_id: teamId,
      partner_client_id: partnerClientId,
      // A re-route clears the previous studio's hand-off.
      team_delivery_link: null,
      team_notes: null,
      team_delivered_at: null,
    })
    .eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (teamId && ["paid", "in_progress"].includes(order.status as string)) {
    await notifyTeamOrderPaid({
      teamEmails: await teamEditorEmails(db, teamId),
      orderRef: orderRef(id),
      clientCode: clientCode ?? "new client",
      itemsSummary: itemsSummary(
        order.edi_order_items as { service_type: string; quantity: number }[],
      ),
      rush: order.rush_delivery as boolean,
      eveningWindow: order.evening_window as boolean,
    });
  }

  return NextResponse.json({ ok: true });
}
