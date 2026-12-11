import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { DemoEditJobIdSchema } from "@/lib/validations/demo-edit";
import { buildPollingUrl, pollKontextResult } from "@/lib/bfl";
import { createServiceClient } from "@/lib/supabase-server";
import type { DemoEditJob } from "@/types";

// Public, anonymous poll endpoint for the homepage "try the AI editor" demo.
// Mirrors app/api/admin/ai-edits/[id]/route.ts's BFL polling/Ready-download
// path against demo_edit_jobs/demo-edits, but — unlike the admin route,
// which returns the raw job row — this returns only the shape the public
// homepage UI needs (status + signed before/after URLs once ready), since
// demo_edit_jobs has no client-facing RLS access and we don't want to leak
// internal columns (bfl_request_id, cost_cents, client_ip_hash) to visitors.

const DEMO_BUCKET = "demo-edits";
const SIGNED_URL_TTL_SECONDS = 300;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsedId = DemoEditJobIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid job id" }, { status: 400 });
  }

  const db = createServiceClient();

  let job: DemoEditJob | null;
  try {
    const { data, error: fetchError } = await db
      .from("edi_demo_edit_jobs")
      .select("*")
      .eq("id", parsedId.data)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json(
        { error: "Failed to fetch demo edit job" },
        { status: 500 },
      );
    }
    job = data as DemoEditJob | null;
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch demo edit job" },
      { status: 500 },
    );
  }

  if (!job) {
    return NextResponse.json(
      { error: "Demo edit job not found" },
      { status: 404 },
    );
  }

  try {
    // Idempotent re-poll — once terminal, never hit BFL again.
    if (job.status === "ready" || job.status === "failed") {
      return NextResponse.json(await toPublicResponse(db, job));
    }

    if (job.status !== "processing" || !job.bfl_request_id) {
      return NextResponse.json({ status: job.status });
    }

    let pollResult;
    try {
      pollResult = await pollKontextResult(buildPollingUrl(job.bfl_request_id));
    } catch {
      return NextResponse.json(
        { error: "Failed to poll AI provider" },
        { status: 502 },
      );
    }

    if (pollResult.status === "Pending") {
      return NextResponse.json({ status: "processing" });
    }

    if (pollResult.status === "Error") {
      const errorMessage = pollResult.error ?? "Unknown AI provider error";
      const { data: failedJob, error: updateError } = await db
        .from("edi_demo_edit_jobs")
        .update({ status: "failed", error: errorMessage })
        .eq("id", job.id)
        .select()
        .single();

      if (updateError || !failedJob) {
        return NextResponse.json(
          { error: "Failed to update demo edit job" },
          { status: 500 },
        );
      }
      return NextResponse.json({ status: "failed", error: errorMessage });
    }

    // status === "Ready" — download immediately, BFL result URLs expire
    // ~10 min after Ready.
    if (!pollResult.sampleUrl) {
      return NextResponse.json(
        { error: "AI provider reported Ready with no result" },
        { status: 502 },
      );
    }

    let outputBuffer: Buffer;
    try {
      const sampleResponse = await fetch(pollResult.sampleUrl);
      if (!sampleResponse.ok) {
        throw new Error(`Sample download failed (${sampleResponse.status})`);
      }
      outputBuffer = Buffer.from(await sampleResponse.arrayBuffer());
    } catch {
      return NextResponse.json(
        { error: "Failed to download AI result image" },
        { status: 502 },
      );
    }

    const outputPath = `outputs/${randomUUID()}.jpg`;
    const { error: uploadError } = await db.storage
      .from(DEMO_BUCKET)
      .upload(outputPath, outputBuffer, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: "Failed to store AI result image" },
        { status: 500 },
      );
    }

    const { data: readyJob, error: readyUpdateError } = await db
      .from("edi_demo_edit_jobs")
      .update({ status: "ready", output_storage_path: outputPath })
      .eq("id", job.id)
      .select()
      .single();

    if (readyUpdateError || !readyJob) {
      return NextResponse.json(
        { error: "Failed to update demo edit job" },
        { status: 500 },
      );
    }

    return NextResponse.json(
      await toPublicResponse(db, readyJob as DemoEditJob),
    );
  } catch {
    return NextResponse.json(
      { error: "Something went wrong checking the demo edit" },
      { status: 500 },
    );
  }
}

/**
 * Builds the public-facing response for a job that's already in a terminal
 * (or current) state — signs short-lived before/after URLs on "ready" so the
 * homepage can render the comparison without the demo-edits bucket ever
 * being public.
 */
async function toPublicResponse(
  db: ReturnType<typeof createServiceClient>,
  job: DemoEditJob,
): Promise<
  | { status: "pending" | "processing" }
  | { status: "failed"; error: string | null }
  | { status: "ready"; beforeUrl: string; afterUrl: string }
> {
  if (job.status !== "ready") {
    if (job.status === "failed") {
      return { status: "failed", error: job.error };
    }
    return { status: job.status as "pending" | "processing" };
  }

  if (!job.input_storage_path || !job.output_storage_path) {
    return { status: "failed", error: "Demo edit job is missing its images" };
  }

  const [beforeSigned, afterSigned] = await Promise.all([
    db.storage
      .from(DEMO_BUCKET)
      .createSignedUrl(job.input_storage_path, SIGNED_URL_TTL_SECONDS),
    db.storage
      .from(DEMO_BUCKET)
      .createSignedUrl(job.output_storage_path, SIGNED_URL_TTL_SECONDS),
  ]);

  if (
    beforeSigned.error ||
    afterSigned.error ||
    !beforeSigned.data?.signedUrl ||
    !afterSigned.data?.signedUrl
  ) {
    return { status: "failed", error: "Failed to sign result URLs" };
  }

  return {
    status: "ready",
    beforeUrl: beforeSigned.data.signedUrl,
    afterUrl: afterSigned.data.signedUrl,
  };
}
