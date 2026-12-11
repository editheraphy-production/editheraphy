import { getAdminActor } from "@/lib/admin-session";
import { revalidatePath } from "next/cache";
import { BUSINESS_EMAIL } from "@/lib/business-contact";
import { issueEditorSetup } from "@/lib/editor-setup";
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
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Sign in to Editors Admin.", loginUrl: "/admin/login" }, { status: 401 });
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
  async function invite(username: string, code: string) {
    try {
      await sendEditorInvitation(db, application!.email, username, code);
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
      if (error) return NextResponse.json({ error: "Could not update the studio profile." }, { status: 500 });
      revalidatePath("/editors");
      revalidatePath("/editors/[slug]", "page");
      return NextResponse.json({ ok: true });
    }
    const issued = await issueEditorSetup((hash) => db.rpc("edi_issue_editor_setup", { p_application: id, p_hash: hash }));
    if (issued.error) return NextResponse.json({ error: "Could not issue a setup passcode." }, { status: 503 });
    if (!issued.data || !issued.code) return NextResponse.json({ error: "This studio login is already active or unavailable." }, { status: 409 });
    const invitationSent = await invite(String(issued.data), issued.code);
    return NextResponse.json({ ok: true, invitationSent, setupPasscode: issued.code }, { headers: { "Cache-Control": "no-store" } });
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
        replyTo: process.env.LEAD_NOTIFY_EMAIL ?? BUSINESS_EMAIL,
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

  const username = `${slugify(application.team_name)}-${id.slice(0, 8)}`;
  const audit = { p_id: id, p_team: partnerTeamId ?? null, p_slug: username, p_note: note ?? null, p_actor: actor.userId, p_role: actor.role };
  if (action === "reject") {
    const { error } = await db.rpc("edi_staff_review_application", { ...audit, p_approve: false });
    return error ? NextResponse.json({ error: "Could not reject this application. Refresh and try again." }, { status: 409 })
      : NextResponse.json({ ok: true, status: "rejected" });
  }

  const issued = await issueEditorSetup((hash) =>
    db.rpc("edi_staff_approve_and_publish_editor", { ...audit, p_hash: hash }).single<{ team_id: string; username: string }>());
  if (issued.error || !issued.data || !issued.code) {
    const conflict = issued.error?.code === "P0001" || issued.error?.code === "23505";
    return NextResponse.json({
      error: conflict ? "This application is no longer pending or the email already belongs to an editor." : "Could not approve the application.",
    }, { status: conflict ? 409 : 500 });
  }

  revalidatePath("/editors");
  revalidatePath("/editors/[slug]", "page");
  const invitationSent = await invite(issued.data.username, issued.code);
  return NextResponse.json({ ok: true, status: "approved", partnerTeamId: issued.data.team_id, invitationSent, setupPasscode: issued.code },
    { headers: { "Cache-Control": "no-store" } });
}
