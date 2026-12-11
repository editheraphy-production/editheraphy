import { NextResponse } from "next/server";
import { recordLeadEvent } from "@tbc/crm";
import { countRollingWindow, resolveClientIp } from "@tbc/rate-limit";
import { createServiceClient, getSessionUser } from "@/lib/supabase-server";
import { hashClientIp, isDemoIpSaltConfigured } from "@/lib/rate-limit";
import { PARTNER_TEAMS } from "@/lib/partners";
import {
  SampleRequestSchema,
  WEEKLY_VOLUME_LABELS,
  type SampleRequestRow,
} from "@/lib/samples";
import {
  notifyOperatorSampleRequested,
  sendSampleReceivedToPhotographer,
} from "@/lib/email/sample-notify";

// Public "request a free sample from <studio>" endpoint — the conversion point
// every ad campaign lands on. Records the request, alerts Editheraphy with BOTH
// the photographer and the requested studio, and confirms to the photographer.
// The studio is NOT emailed here: Editheraphy assigns (and can re-route) first.

const PER_IP_DAILY_LIMIT = 5;
const PER_EMAIL_DAILY_LIMIT = 3;
const ALLOWED_ATTRIBUTION_KEYS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "fbclid",
]);

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = SampleRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }
  const input = parsed.data;

  // Honeypot filled → pretend success, store nothing.
  if (input.website) return NextResponse.json({ ok: true });

  const staticTeam =
    input.team === "match"
      ? null
      : (PARTNER_TEAMS.find((t) => t.slug === input.team) ?? null);
  if (input.team !== "match" && !staticTeam) {
    return NextResponse.json({ error: "Unknown studio" }, { status: 400 });
  }

  let db;
  try {
    db = createServiceClient();
  } catch {
    return NextResponse.json(
      { error: "Sample requests are temporarily unavailable." },
      { status: 503 },
    );
  }

  // Rate limits: per IP (when a salt is available) and per email.
  const ip = resolveClientIp(req);
  const ipHash = ip && isDemoIpSaltConfigured() ? hashClientIp(ip) : null;
  try {
    if (ipHash) {
      const ipCount = await countRollingWindow(
        db,
        "edi_sample_requests",
        "client_ip_hash",
        ipHash,
      );
      if (ipCount >= PER_IP_DAILY_LIMIT) {
        return NextResponse.json(
          { error: "Too many sample requests today. Try again tomorrow." },
          { status: 429 },
        );
      }
    }
    const emailCount = await countRollingWindow(
      db,
      "edi_sample_requests",
      "photographer_email",
      input.email,
    );
    if (emailCount >= PER_EMAIL_DAILY_LIMIT) {
      return NextResponse.json(
        {
          error:
            "You've already sent samples today — we'll be in touch shortly.",
        },
        { status: 429 },
      );
    }
  } catch (err) {
    console.error("[samples/request] quota check failed:", err);
  }

  let requestedTeamId: string | null = null;
  if (staticTeam) {
    const { data: team } = await db
      .from("edi_partner_teams")
      .select("id")
      .eq("slug", staticTeam.slug)
      .maybeSingle();
    requestedTeamId = team?.id ?? null;
  }

  const attribution = Object.fromEntries(
    Object.entries(input.attribution ?? {}).filter(([k]) =>
      ALLOWED_ATTRIBUTION_KEYS.has(k),
    ),
  );

  const user = await getSessionUser();

  // Generate the client code in the DB (collision-checked against both tables).
  const { data: code, error: codeErr } = await db.rpc(
    "edi_generate_client_code",
  );
  if (codeErr || typeof code !== "string") {
    console.error("[samples/request] code generation failed:", codeErr);
    return NextResponse.json(
      { error: "Could not save your request. Please try again." },
      { status: 500 },
    );
  }

  const { data: row, error } = await db
    .from("edi_sample_requests")
    .insert({
      client_code: code,
      photographer_name: input.name,
      photographer_email: input.email,
      business_name: input.businessName ?? null,
      phone: input.phone ?? null,
      weekly_volume: input.weeklyVolume,
      auth_user_id: user?.id ?? null,
      file_link: input.fileLink,
      services: input.services,
      style_notes: input.styleNotes ?? null,
      requested_team_id: requestedTeamId,
      attribution,
      source_path: input.sourcePath ?? null,
      client_ip_hash: ipHash,
    })
    .select("*")
    .single();

  if (error || !row) {
    console.error("[samples/request] insert failed:", error);
    return NextResponse.json(
      { error: "Could not save your request. Please try again." },
      { status: 500 },
    );
  }

  const sample = row as SampleRequestRow;
  const teamName = staticTeam?.name ?? null;

  await Promise.all([
    notifyOperatorSampleRequested(sample, teamName),
    sendSampleReceivedToPhotographer(sample, teamName),
  ]);

  void recordLeadEvent({
    sourceApp: "editheraphy",
    leadType: "contact",
    contact: { fullName: input.name, email: input.email, phone: input.phone },
    sourcePath: input.sourcePath ?? "/samples/request",
    payload: {
      kind: "free_sample",
      sampleId: sample.id,
      clientCode: sample.client_code,
      requestedTeam: staticTeam?.slug ?? "match",
      volumeLabel: WEEKLY_VOLUME_LABELS[input.weeklyVolume],
      services: input.services,
      attribution,
    },
  });

  return NextResponse.json({
    ok: true,
    trackUrl: `/samples/${sample.public_token}`,
  });
}
