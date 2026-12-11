import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";
import { teamEditorEmails } from "@/lib/portal-session";
import { grantClientPortalAccess, syncClientClaims } from "@/lib/client-access";
import {
  SampleDecisionSchema,
  redactContactDetails,
  type SampleRequestRow,
} from "@/lib/samples";
import {
  notifyOperatorSampleDecision,
  sendClientPortalInvite,
  notifyTeamSampleApproved,
  notifyTeamSampleRevision,
} from "@/lib/email/sample-notify";

type Db = ReturnType<typeof createServiceClient>;

// The photographer validates the edited sample from /samples/<token>. The token
// is an unguessable UUID only ever emailed to the photographer, same model as
// the public /orders/<id> page.
//
// Approve → the photographer becomes a client of that studio under the SAME
// code the studio already knows them by, so the studio never learns anything new.

async function linkClientToTeam(
  db: Db,
  sample: SampleRequestRow,
  teamId: string,
): Promise<{ clientId: string; authUserId: string | null }> {
  // 1. An existing client record: this sample's, the signed-in requester's, or
  //    a self-registered one with the same email that has no studio yet.
  let existing: { id: string; auth_user_id: string | null } | null = null;
  if (sample.partner_client_id) {
    const { data } = await db
      .from("edi_partner_clients")
      .select("id, auth_user_id")
      .eq("id", sample.partner_client_id)
      .maybeSingle();
    existing = data;
  }
  if (!existing && sample.auth_user_id) {
    const { data } = await db
      .from("edi_partner_clients")
      .select("id, auth_user_id")
      .eq("auth_user_id", sample.auth_user_id)
      .maybeSingle();
    existing = data;
  }
  if (!existing) {
    const { data } = await db
      .from("edi_partner_clients")
      .select("id, auth_user_id")
      .ilike(
        "contact_email",
        sample.photographer_email.replace(/[%_\\]/g, "\\$&"),
      )
      .is("partner_team_id", null)
      .limit(1)
      .maybeSingle();
    existing = data;
  }

  let clientId: string;
  let authUserId: string | null;

  if (existing) {
    const { error } = await db
      .from("edi_partner_clients")
      .update({ partner_team_id: teamId, code_name: sample.client_code })
      .eq("id", existing.id);
    if (error) throw new Error(error.message);
    clientId = existing.id;
    authUserId = existing.auth_user_id;
  } else {
    const { data, error } = await db
      .from("edi_partner_clients")
      .insert({
        partner_team_id: teamId,
        business_name: sample.business_name ?? sample.photographer_name,
        contact_email: sample.photographer_email,
        code_name: sample.client_code,
        auth_user_id: sample.auth_user_id,
        default_style_preset: sample.style_notes?.slice(0, 500) ?? null,
      })
      .select("id, auth_user_id")
      .single();
    if (error || !data) throw new Error(error?.message ?? "insert failed");
    clientId = data.id;
    authUserId = data.auth_user_id;
  }

  // Keep an existing login's claims in step with the match (never overwrites a
  // role that belongs to another TBC app).
  if (authUserId) {
    await syncClientClaims(db, { authUserId, clientId, teamId }).catch(
      (err: unknown) =>
        console.error("[samples/decision] claims sync failed:", err),
    );
  }

  return { clientId, authUserId };
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!z.string().uuid().safeParse(token).success) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = SampleDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }
  const { decision, feedback } = parsed.data;

  let db: Db;
  try {
    db = createServiceClient();
  } catch {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const { data: row } = await db
    .from("edi_sample_requests")
    .select("*")
    .eq("public_token", token)
    .maybeSingle();
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const sample = row as SampleRequestRow;

  if (sample.status !== "sent_to_client" || !sample.assigned_team_id) {
    return NextResponse.json(
      { error: "This sample isn't waiting for your review" },
      { status: 409 },
    );
  }
  const teamId = sample.assigned_team_id;

  // The studio reads client_feedback, so store the redacted version.
  const teamSafeFeedback = feedback
    ? redactContactDetails(feedback).text
    : null;
  const now = new Date().toISOString();

  // Claim the transition first (guarded on status) so a double click can't
  // create two client records.
  const { data: claimed, error: claimErr } = await db
    .from("edi_sample_requests")
    .update({
      status: decision === "approve" ? "approved" : "changes_requested",
      client_feedback: teamSafeFeedback,
      decided_at: now,
    })
    .eq("id", sample.id)
    .eq("status", "sent_to_client")
    .select("id")
    .maybeSingle();
  if (claimErr) {
    return NextResponse.json({ error: claimErr.message }, { status: 500 });
  }
  if (!claimed) {
    return NextResponse.json(
      { error: "This sample was already reviewed" },
      { status: 409 },
    );
  }

  const [{ data: team }, teamEmails] = await Promise.all([
    db
      .from("edi_partner_teams")
      .select("display_name")
      .eq("id", teamId)
      .maybeSingle(),
    teamEditorEmails(db, teamId),
  ]);

  let inviteNote: string | null = null;
  if (decision === "approve") {
    try {
      const { clientId, authUserId } = await linkClientToTeam(
        db,
        sample,
        teamId,
      );
      await db
        .from("edi_sample_requests")
        .update({ partner_client_id: clientId })
        .eq("id", sample.id);

      // Portal access with zero operator work: new photographers get a
      // one-click sign-in link; existing logins just sign in as usual.
      const access = authUserId
        ? null
        : await grantClientPortalAccess(db, {
            email: sample.photographer_email,
            clientId,
            teamId,
          });
      if (access && !access.ok) {
        inviteNote = `Portal invite NOT sent (${access.reason}: ${access.detail}) — issue a login manually.`;
      } else {
        await sendClientPortalInvite({
          to: sample.photographer_email,
          name: sample.photographer_name,
          teamName: team?.display_name ?? null,
          loginUrl: access?.ok ? access.loginUrl : null,
        });
        await db
          .from("edi_sample_requests")
          .update({ login_link_sent_at: new Date().toISOString() })
          .eq("id", sample.id);
        inviteNote = "Portal invite emailed to the photographer automatically.";
      }
    } catch (err) {
      // The approval stands; the operator email tells them to finish linking.
      console.error("[samples/decision] client link failed:", err);
      inviteNote = "Linking the client record FAILED — finish it in admin.";
    }
    await notifyTeamSampleApproved({
      teamEmails,
      clientCode: sample.client_code,
    });
  } else {
    await notifyTeamSampleRevision({
      teamEmails,
      clientCode: sample.client_code,
      feedback: teamSafeFeedback,
    });
  }

  await notifyOperatorSampleDecision({
    sample,
    teamName: team?.display_name ?? null,
    decision,
    feedback: feedback ?? null,
    inviteNote: decision === "approve" ? inviteNote : null,
  });

  return NextResponse.json({ ok: true });
}
