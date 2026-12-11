import { createHash } from "node:crypto";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";

// Admin-only (gated by proxy.ts on /api/admin/*). Approving an application is
// what actually creates an editor's ability to sign in:
//
//   1. a partner team, if this application isn't joining an existing one
//   2. an edi_partner_accounts row carrying their email, auth_user_id null
//
// The account row is deliberately created WITHOUT a user attached. The
// applicant's next Google sign-in matches on email and binds it — so no
// password is ever generated, sent, or stored, and approval needs nothing
// from the applicant in the moment.

const ReviewSchema = z.object({
  action: z.enum(["approve", "reject", "reply"]),
  note: z.string().trim().max(1000).optional(),
  // Attach to an existing team instead of creating one.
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
    .select("id, team_name, contact_name, email, status")
    .eq("id", id)
    .maybeSingle();

  if (readError) {
    return NextResponse.json({ error: readError.message }, { status: 500 });
  }
  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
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
    const { error } = await db
      .from("edi_partner_applications")
      .update({
        status: "rejected",
        reviewed_at: new Date().toISOString(),
        review_note: note ?? null,
      })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, status: "rejected" });
  }

  // --- approve ---
  let teamId = partnerTeamId ?? null;

  if (!teamId) {
    const { data: team, error: teamError } = await db
      .from("edi_partner_teams")
      .insert({
        slug: `${slugify(application.team_name)}-${id.slice(0, 8)}`,
        display_name: application.team_name,
        status: "active",
      })
      .select("id")
      .single();

    if (teamError || !team) {
      return NextResponse.json(
        { error: teamError?.message ?? "Could not create the partner team" },
        { status: 500 },
      );
    }
    teamId = team.id;
  }

  const { error: accountError } = await db
    .from("edi_partner_accounts")
    .insert({
      partner_team_id: teamId,
      email: application.email,
      display_name: application.contact_name,
      // role defaults to 'editor' (edi_partner_account_role). That is the
      // team-membership role, not the auth app_metadata role — don't conflate
      // them.
    });

  if (accountError) {
    return NextResponse.json(
      { error: `Team created, but the editor account failed: ${accountError.message}` },
      { status: 500 },
    );
  }

  const { error: updateError } = await db
    .from("edi_partner_applications")
    .update({
      status: "approved",
      reviewed_at: new Date().toISOString(),
      review_note: note ?? null,
      partner_team_id: teamId,
    })
    .eq("id", id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, status: "approved", partnerTeamId: teamId });
}
