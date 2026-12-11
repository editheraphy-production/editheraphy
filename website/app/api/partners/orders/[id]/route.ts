import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePortalCaller, portalErrorResponse } from "@/lib/portal-session";
import { isHttpUrl } from "@/lib/safe-url";
import { redactContactDetails } from "@/lib/samples";
import { orderRef } from "@/lib/studio-orders";
import { notifyOperatorTeamOrderDelivered } from "@/lib/email/sample-notify";

// Studio actions on an order routed to it:
//   start   → paid → in_progress
//   deliver → edited link to Editheraphy QC (status quality_check). Editheraphy
//             delivers to the client through the existing admin deliver form,
//             so the studio never contacts the client directly.
const ActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({
    action: z.literal("deliver"),
    deliveryLink: z
      .string()
      .trim()
      .max(2048)
      .refine(
        (v) => isHttpUrl(v) && v.startsWith("https://"),
        "Use a secure https:// share link",
      ),
    notes: z.string().trim().max(2000).optional(),
  }),
]);

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const caller = await requirePortalCaller(["editor"]);
    if (caller.kind !== "editor") throw new Error("unreachable");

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
    const parsed = ActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 },
      );
    }
    const action = parsed.data;

    if (action.action === "start") {
      const { data, error } = await caller.db
        .from("edi_orders")
        .update({ status: "in_progress" })
        .eq("id", id)
        .eq("assigned_team_id", caller.teamId)
        .eq("status", "paid")
        .select("id")
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) {
        return NextResponse.json(
          { error: "Only paid orders can be started" },
          { status: 409 },
        );
      }
      return NextResponse.json({ ok: true });
    }

    const notes = action.notes ? redactContactDetails(action.notes).text : null;
    const { data: updated, error } = await caller.db
      .from("edi_orders")
      .update({
        team_delivery_link: action.deliveryLink,
        team_notes: notes,
        team_delivered_at: new Date().toISOString(),
        status: "quality_check",
      })
      .eq("id", id)
      .eq("assigned_team_id", caller.teamId)
      .in("status", ["paid", "in_progress", "quality_check"])
      .select("id, partner_client_id")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!updated) {
      return NextResponse.json(
        { error: "This order isn't open for delivery" },
        { status: 409 },
      );
    }

    const [{ data: team }, { data: client }] = await Promise.all([
      caller.db
        .from("edi_partner_teams")
        .select("display_name")
        .eq("id", caller.teamId)
        .maybeSingle(),
      updated.partner_client_id
        ? caller.db
            .from("edi_partner_clients")
            .select("code_name")
            .eq("id", updated.partner_client_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    await notifyOperatorTeamOrderDelivered({
      orderId: updated.id,
      orderRef: orderRef(updated.id),
      clientCode: client?.code_name ?? "—",
      teamName: team?.display_name ?? "Partner studio",
      deliveryLink: action.deliveryLink,
      notes,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return portalErrorResponse(err);
  }
}
