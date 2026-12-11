import { createHash } from "node:crypto";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEditorInvitation } from "@/lib/email/editor-invitation";
import { createServiceClient } from "@/lib/supabase-server";

const ReviewSchema = z.object({
  action: z.enum(["approve", "reject", "reply", "invite", "profile"]),
  note: z.string().trim().max(1000).optional(),
  // Attach to an existing team instead of creating one.
  displayName: z.string().trim().min(2).max(100).optional(),
  bio: z.string().trim().max(1000).optional(),
  partnerTeamId: z.string().uuid().optional(),
});

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "partner-team"
  );
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const { action, note, partnerTeamId } = parsed.data;
  const db = createServiceClient();

  const { data: application, error: readError } = await db
    .from("edi_partner_applications")
    .select("id, team_name, contact_name, email, status, partner_team_id")
    .eq("id", id)
    .maybeSingle();

  if (readError) {
    return NextResponse.json({ error: readError.message }, { status: 500 });
  }
  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }
  async function invite(username: string) {
    try {
      await sendEditorInvitation(db, application!.email, username);
      return true;
    } catch {
      console.error("[applications/invite] delivery failed");
      return false;
    }
  }

  if (action === "invite" || action === "profile") {
    if (application.status !== "approved" || !application.partner_team_id) {
      return NextResponse.json({ error: "Approve the application first." }, { status: 409 });
    }
    if (action === "profile") {
      const { displayName, bio } = parsed.data;
      if (!displayName) return NextResponse.json({ error: "Enter a studio name." }, { status: 400 });
      const { error } = await db.from("edi_partner_teams")
        .update({ display_name: displayName, bio: bio || null })
        .eq("id", application.partner_team_id);
      return error
        ? NextResponse.json({ error: "Could not update the studio profile." }, { status: 500 })
        : NextResponse.json({ ok: true });
    }
    const { data: account } = await db.from("edi_partner_accounts")
      .select("username")
      .eq("partner_team_id", application.partner_team_id)
      .eq("email", application.email.toLowerCase())
      .maybeSingle();
    if (!account?.username || !(await invite(account.username))) {
      return NextResponse.json({ error: "Could not send the studio invitation. Check the sender settings before retrying." }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "reply") {
    if (!note) {
      return NextResponse.json({ error: "Enter a message before sending." }, { status: 400 });
    }
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: "Applicant email is unavailable." }, { status: 503 });
    }
    const messageHash = createHash("sha256").update(note).digest("hex");
    try {
      await sendEmail({
        from: FROM_EMAIL,
        to: application.email,
        replyTo: process.env.LEAD_NOTIFY_EMAIL ?? FROM_EMAIL,
        subject: "Your Editheraphy editor application",
        text: note,
      }, { idempotencyKey: `editor-application-${id}-${messageHash}` });
    } catch (error) {
      console.error("[applications/reply] send failed", error);
      return NextResponse.json({ error: "Could not send the email. Try again." }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  }

  if (application.status !== "pending") {
    return NextResponse.json(
      { error: `This application is already ${application.status}.` },
      { status: 409 },
    );
  }

  if (action === "reject") {
    const { data, error } = await db
      .from("edi_partner_applications")
      .update({
        status: "rejected",
        reviewed_at: new Date().toISOString(),
        review_note: note ?? null,
      })
      .eq("id", id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (!data && !error) return NextResponse.json({ error: "Application is no longer pending." }, { status: 409 });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, status: "rejected" });
  }

  const username = `${slugify(application.team_name)}-${id.slice(0, 8)}`;
  const { data: approval, error } = await db.rpc("edi_approve_editor_application", {
    p_application_id: id,
    p_team_id: partnerTeamId ?? null,
    p_slug: username,
    p_note: note ?? null,
  }).single<{ team_id: string; username: string }>();

  if (error || !approval) {
    console.error("[applications/approve] could not approve", error?.code);
    const conflict = error?.code === "P0001" || error?.code === "23505";
    return NextResponse.json({
      error: conflict ? "This application is no longer pending or the email already belongs to an editor." : "Could not approve the application.",
    }, { status: conflict ? 409 : 500 });
  }

  const invitationSent = await invite(approval.username);
  return NextResponse.json({ ok: true, status: "approved", partnerTeamId: approval.team_id, invitationSent });
}
