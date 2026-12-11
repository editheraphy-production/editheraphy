import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePortalCaller, portalErrorResponse } from "@/lib/portal-session";
import { TeamSampleDeliverySchema, redactContactDetails } from "@/lib/samples";
import { notifyOperatorTeamDelivered } from "@/lib/email/sample-notify";

// A studio submits the edited sample link. It goes to Editheraphy QC — never
// straight to the photographer — so the studio can't slip contact details in.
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
    const parsed = TeamSampleDeliverySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 },
      );
    }

    const notes = parsed.data.notes
      ? redactContactDetails(parsed.data.notes).text
      : null;

    // Scoped update: only this studio's sample, only while it's being edited.
    const { data: updated, error } = await caller.db
      .from("edi_sample_requests")
      .update({
        team_delivery_link: parsed.data.deliveryLink,
        team_notes: notes,
        team_delivered_at: new Date().toISOString(),
        status: "team_delivered",
      })
      .eq("id", id)
      .eq("assigned_team_id", caller.teamId)
      .in("status", ["assigned", "changes_requested", "team_delivered"])
      .select("id, client_code")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!updated) {
      return NextResponse.json(
        { error: "This sample isn't open for delivery" },
        { status: 409 },
      );
    }

    const { data: team } = await caller.db
      .from("edi_partner_teams")
      .select("display_name")
      .eq("id", caller.teamId)
      .maybeSingle();

    await notifyOperatorTeamDelivered({
      sampleId: updated.id,
      clientCode: updated.client_code,
      teamName: team?.display_name ?? "Partner studio",
      deliveryLink: parsed.data.deliveryLink,
      notes,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return portalErrorResponse(err);
  }
}
