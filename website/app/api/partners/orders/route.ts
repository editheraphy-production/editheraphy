import { NextResponse } from "next/server";
import { requirePortalCaller, portalErrorResponse } from "@/lib/portal-session";
import { redactContactDetails } from "@/lib/samples";
import {
  STUDIO_VISIBLE_ORDER_STATUSES,
  TEAM_SAFE_ORDER_COLUMNS,
  orderRef,
} from "@/lib/studio-orders";

// zod-api: exempt GET-only list; no request input — team comes from the session.

// Paid orders routed to the caller's studio. Price-free and identity-free:
// TEAM_SAFE_ORDER_COLUMNS + the client's code name. Client notes are redacted
// on the way out in case a photographer typed contact details into them.
export async function GET() {
  try {
    const caller = await requirePortalCaller(["editor"]);
    if (caller.kind !== "editor") throw new Error("unreachable");

    const { data, error } = await caller.db
      .from("edi_orders")
      .select(TEAM_SAFE_ORDER_COLUMNS)
      .eq("assigned_team_id", caller.teamId)
      .in("status", [...STUDIO_VISIBLE_ORDER_STATUSES])
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);

    const rows = data ?? [];
    const clientIds = [
      ...new Set(
        rows.map((r) => r.partner_client_id as string | null).filter(Boolean),
      ),
    ] as string[];
    const { data: clients } = clientIds.length
      ? await caller.db
          .from("edi_partner_clients")
          .select("id, code_name")
          .in("id", clientIds)
          .eq("partner_team_id", caller.teamId)
      : { data: [] as { id: string; code_name: string }[] };
    const codes = new Map(
      (clients ?? []).map((c) => [c.id as string, c.code_name as string]),
    );

    const orders = rows.map((r) => ({
      id: r.id as string,
      ref: orderRef(r.id as string),
      createdAt: r.created_at as string,
      status: r.status as string,
      clientCode: codes.get(r.partner_client_id as string) ?? "—",
      fileLink: r.file_link as string,
      notes: r.special_notes
        ? redactContactDetails(r.special_notes as string).text
        : null,
      rush: r.rush_delivery as boolean,
      eveningWindow: r.evening_window as boolean,
      paidAt: r.paid_at as string | null,
      deliveredAt: r.delivered_at as string | null,
      teamDeliveryLink: r.team_delivery_link as string | null,
      teamDeliveredAt: r.team_delivered_at as string | null,
      items: (
        (r.edi_order_items ?? []) as {
          service_type: string;
          quantity: number;
        }[]
      ).map((i) => ({ serviceType: i.service_type, quantity: i.quantity })),
    }));

    return NextResponse.json({ orders });
  } catch (err) {
    return portalErrorResponse(err);
  }
}
