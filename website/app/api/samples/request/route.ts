import { NextResponse } from "next/server";
import { countRollingWindow, resolveClientIp } from "@/lib/request-quota";
import { createServiceClient, getSessionUser } from "@/lib/supabase-server";
import { hashClientIp, isDemoIpSaltConfigured } from "@/lib/rate-limit";
import { loadPublicStudios } from "@/lib/public-studios";
import {
  redactContactDetails,
  SampleRequestSchema,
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

  let requestedTeam: { id: string; display_name: string } | null = null;
  if (input.team !== "match") {
    try {
      const [studio] = await loadPublicStudios(db, input.team);
      if (!studio?.acceptsSamples) {
        return NextResponse.json({ error: "That studio is no longer available. Choose another studio or select Help me find a team." }, { status: 409 });
      }
      requestedTeam = studio;
    } catch (error) {
      console.error("[samples/request] studio lookup failed:", error);
      return NextResponse.json({ error: "Could not check studio availability. Please try again." }, { status: 503 });
    }
  }

  const attribution = Object.fromEntries(
    Object.entries(input.attribution ?? {}).filter(([k]) =>
      ALLOWED_ATTRIBUTION_KEYS.has(k),
    ),
  );

  const user = await getSessionUser();

  const { data: row, error } = await db
    .from("edi_sample_requests")
    .insert({
      photographer_name: input.name,
      photographer_email: input.email,
      business_name: input.businessName ?? null,
      phone: input.phone ?? null,
      weekly_volume: input.weeklyVolume,
      auth_user_id: user?.email_confirmed_at && user.email?.trim().toLowerCase() === input.email ? user.id : null,
      file_link: input.fileLink,
      services: input.services,
      style_notes: input.styleNotes ? redactContactDetails(input.styleNotes).text : null,
      requested_team_id: requestedTeam?.id ?? null,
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
  const teamName = requestedTeam?.display_name ?? null;

  await Promise.all([
    notifyOperatorSampleRequested(sample, teamName),
    sendSampleReceivedToPhotographer(sample, teamName),
  ]);

  return NextResponse.json({
    ok: true,
    trackUrl: `/samples/${sample.public_token}`,
  });
}
