import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";
import { getAdminActor } from "@/lib/admin-session";
import { sampleStudios } from "@/lib/sample-studios";
import { teamEditorEmails } from "@/lib/portal-session";
import {
  AdminSampleActionSchema,
  type SampleRequestRow,
  type SampleStatus,
} from "@/lib/samples";
import {
  notifyTeamSampleAssigned,
  sendSampleReadyToPhotographer,
} from "@/lib/email/sample-notify";

// Admin-only (proxy.ts gates /api/admin/*). Editheraphy is the only party that
// moves a sample between studio and photographer:
//   assign          → studio gets the brief under the client CODE only
//   send_to_client  → after QC, photographer gets the edited link to validate
//   decline / note  → housekeeping

const ASSIGNABLE: SampleStatus[] = [
  "requested",
  "assigned",
  "changes_requested",
];
const SENDABLE: SampleStatus[] = [
  "assigned",
  "team_delivered",
  "changes_requested",
];

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getAdminActor();
  if (actor?.role !== "admin") return NextResponse.json({ error: "Main admin access required." }, { status: actor ? 403 : 401 });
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
  const parsed = AdminSampleActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }
  const action = parsed.data;

  const db = createServiceClient();
  const { data: current, error: readErr } = await db
    .from("edi_sample_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (readErr) {
    return NextResponse.json({ error: readErr.message }, { status: 500 });
  }
  if (!current) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const sample = current as SampleRequestRow;
  const now = new Date().toISOString();

  if (action.action === "quick_assign") {
    const { data: teamId, error } = await db.rpc("edi_quick_assign_sample", { p_sample: id, p_actor: actor.userId });
    if (error) return NextResponse.json({ error: "Could not assign the sample. Try again." }, { status: 503 });
    if (!teamId) return NextResponse.json({ error: "No available studio or this sample was already assigned." }, { status: 409 });
    const [team, teamEmails] = await Promise.all([
      db.from("edi_partner_teams").select("display_name").eq("id", teamId).maybeSingle(),
      teamEditorEmails(db, teamId),
    ]);
    await notifyTeamSampleAssigned({
      teamEmails, teamName: team.data?.display_name ?? "your team", clientCode: sample.client_code,
      services: sample.services, styleNotes: sample.style_notes, fileLink: sample.file_link,
    });
    return NextResponse.json({ ok: true, teamName: team.data?.display_name ?? null });
  }

  if (action.action === "assign") {
    if (!ASSIGNABLE.includes(sample.status)) {
      return NextResponse.json(
        { error: `Can't assign a sample that is ${sample.status}` },
        { status: 409 },
      );
    }
    const { data: team, error: teamError } = await sampleStudios(db).eq("id", action.teamId).maybeSingle();
    if (teamError) return NextResponse.json({ error: "Could not check studio availability." }, { status: 503 });
    if (!team) {
      return NextResponse.json({ error: "Choose an active studio with an enabled editor login." }, { status: 409 });
    }

    const { data: assigned, error } = await db
      .from("edi_sample_requests")
      .update({
        assigned_team_id: team.id,
        status: "assigned",
        assigned_at: now,
        // A re-route clears the previous studio's delivery.
        team_delivery_link: null,
        team_notes: null,
        team_delivered_at: null,
      })
      .eq("id", id)
      .eq("updated_at", sample.updated_at)
      .select("id")
      .maybeSingle();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!assigned) return NextResponse.json({ error: "This sample changed. Refresh and try again." }, { status: 409 });

    await notifyTeamSampleAssigned({
      teamEmails: await teamEditorEmails(db, team.id),
      teamName: team.display_name,
      clientCode: sample.client_code,
      services: sample.services,
      styleNotes: sample.style_notes,
      fileLink: sample.file_link,
    });
    return NextResponse.json({ ok: true });
  }

  if (action.action === "send_to_client") {
    if (!SENDABLE.includes(sample.status) || !sample.assigned_team_id) {
      return NextResponse.json(
        { error: "Assign the sample to a studio before sending it" },
        { status: 409 },
      );
    }
    const { error } = await db
      .from("edi_sample_requests")
      .update({
        delivered_link: action.deliveredLink,
        status: "sent_to_client",
        sent_to_client_at: now,
      })
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    const { data: team } = await db
      .from("edi_partner_teams")
      .select("display_name")
      .eq("id", sample.assigned_team_id)
      .maybeSingle();
    await sendSampleReadyToPhotographer({
      sample,
      teamName: team?.display_name ?? null,
      note: action.note ?? null,
    });
    return NextResponse.json({ ok: true });
  }

  if (action.action === "decline") {
    if (sample.status === "approved") {
      return NextResponse.json(
        { error: "Approved samples can't be declined" },
        { status: 409 },
      );
    }
    const { error } = await db
      .from("edi_sample_requests")
      .update({
        status: "declined",
        decided_at: now,
        admin_notes: action.note ?? sample.admin_notes,
      })
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  // note
  const { error } = await db
    .from("edi_sample_requests")
    .update({ admin_notes: action.note || null })
    .eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
