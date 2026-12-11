import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";
import { grantClientPortalAccess } from "@/lib/client-access";
import { sendClientPortalInvite } from "@/lib/email/sample-notify";

// "Email me a new sign-in link" from /samples/<token> once matched. The link is
// only ever sent to the photographer's own address on file — never returned in
// the response — so holding the token can't be turned into account access.

const RESEND_COOLDOWN_MS = 5 * 60 * 1000;
const TokenSchema = z.string().uuid();

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!TokenSchema.safeParse(token).success) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let db;
  try {
    db = createServiceClient();
  } catch {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const { data: sample } = await db
    .from("edi_sample_requests")
    .select(
      "id, status, photographer_email, photographer_name, partner_client_id, assigned_team_id, login_link_sent_at",
    )
    .eq("public_token", token)
    .maybeSingle();
  if (!sample)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (
    sample.status !== "approved" ||
    !sample.partner_client_id ||
    !sample.assigned_team_id
  ) {
    return NextResponse.json(
      { error: "Portal access opens once you approve a sample." },
      { status: 409 },
    );
  }
  if (
    sample.login_link_sent_at &&
    Date.now() - new Date(sample.login_link_sent_at).getTime() <
      RESEND_COOLDOWN_MS
  ) {
    return NextResponse.json(
      { error: "We just sent a link — check your inbox (and spam)." },
      { status: 429 },
    );
  }

  const [{ data: team }, access] = await Promise.all([
    db
      .from("edi_partner_teams")
      .select("display_name")
      .eq("id", sample.assigned_team_id)
      .maybeSingle(),
    grantClientPortalAccess(db, {
      email: sample.photographer_email,
      clientId: sample.partner_client_id,
      teamId: sample.assigned_team_id,
    }),
  ]);
  if (!access.ok) {
    console.error("[samples/login-link]", access.reason, access.detail);
    return NextResponse.json(
      {
        error:
          "We couldn't create a link automatically — we've been notified and will email you shortly.",
      },
      { status: 409 },
    );
  }

  await sendClientPortalInvite({
    to: sample.photographer_email,
    name: sample.photographer_name,
    teamName: team?.display_name ?? null,
    loginUrl: access.loginUrl,
  });
  await db
    .from("edi_sample_requests")
    .update({ login_link_sent_at: new Date().toISOString() })
    .eq("id", sample.id);

  return NextResponse.json({ ok: true });
}
