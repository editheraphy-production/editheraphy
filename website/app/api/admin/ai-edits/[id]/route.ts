import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { AiEditJobIdSchema } from "@/lib/validations/ai-edit";
import { buildPollingUrl, pollKontextResult } from "@/lib/bfl";
import { pollNvidiaImageEdit } from "@/lib/nvidia-image";
import { createServiceClient } from "@/lib/supabase-server";
import type { AiEditJob } from "@/types";

const WORKING_BUCKET = "ai-edits";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsedId = AiEditJobIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { data: null, error: "Invalid job id" },
      { status: 400 },
    );
  }

  const db = createServiceClient();
  const { data: job, error: fetchError } = await db
    .from("edi_ai_edit_jobs")
    .select("*")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json(
      { data: null, error: "Failed to fetch AI edit job" },
      { status: 500 },
    );
  }
  if (!job) {
    return NextResponse.json(
      { data: null, error: "AI edit job not found" },
      { status: 404 },
    );
  }

  const currentJob = job as AiEditJob;

  if (currentJob.provider === "nvidia") {
    return pollNvidiaJob(db, currentJob);
  }

  if (currentJob.provider === "openai_compatible") {
    // openai_compatible jobs resolve to "ready"/"failed" synchronously at
    // creation time (see handleOpenAICompatibleCreate) — there's nothing to
    // poll, just return the job as-is.
    return NextResponse.json({ data: currentJob, error: null });
  }

  // provider === "bfl" — existing path, unchanged.
  if (currentJob.status !== "processing" || !currentJob.bfl_request_id) {
    return NextResponse.json({ data: currentJob, error: null });
  }

  let pollResult;
  try {
    pollResult = await pollKontextResult(
      buildPollingUrl(currentJob.bfl_request_id),
    );
  } catch {
    return NextResponse.json(
      { data: null, error: "Failed to poll AI provider" },
      { status: 502 },
    );
  }

  if (pollResult.status === "Pending") {
    return NextResponse.json({ data: currentJob, error: null });
  }

  if (pollResult.status === "Error") {
    const { data: failedJob, error: updateError } = await db
      .from("edi_ai_edit_jobs")
      .update({
        status: "failed",
        error: pollResult.error ?? "Unknown AI provider error",
      })
      .eq("id", currentJob.id)
      .select()
      .single();

    if (updateError || !failedJob) {
      return NextResponse.json(
        { data: null, error: "Failed to update AI edit job" },
        { status: 500 },
      );
    }
    return NextResponse.json({ data: failedJob, error: null });
  }

  // status === "Ready" — download immediately, BFL result URLs expire ~10 min.
  if (!pollResult.sampleUrl) {
    return NextResponse.json(
      { data: null, error: "AI provider reported Ready with no result" },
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
      { data: null, error: "Failed to download AI result image" },
      { status: 502 },
    );
  }

  const outputPath = `outputs/${randomUUID()}.jpeg`;
  const { error: uploadError } = await db.storage
    .from(WORKING_BUCKET)
    .upload(outputPath, outputBuffer, {
      contentType: "image/jpeg",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { data: null, error: "Failed to store AI result image" },
      { status: 500 },
    );
  }

  const { data: readyJob, error: readyUpdateError } = await db
    .from("edi_ai_edit_jobs")
    .update({ status: "ready", output_storage_path: outputPath })
    .eq("id", currentJob.id)
    .select()
    .single();

  if (readyUpdateError || !readyJob) {
    return NextResponse.json(
      { data: null, error: "Failed to update AI edit job" },
      { status: 500 },
    );
  }

  return NextResponse.json({ data: readyJob, error: null });
}

/**
 * provider === "nvidia" branch of GET's poll logic. Mirrors the BFL
 * early-return / Pending / Error / Ready handling above exactly, except on
 * Ready it decodes nvidiaResult.imageBase64 directly instead of downloading
 * a sampleUrl — NVIDIA's image-edit response carries the bytes inline (or,
 * for the async path, the poll response does), so no second HTTP fetch is
 * needed the way BFL's expiring sampleUrl requires.
 */
async function pollNvidiaJob(
  db: ReturnType<typeof createServiceClient>,
  currentJob: AiEditJob,
): Promise<NextResponse> {
  if (currentJob.status !== "processing" || !currentJob.nvidia_request_id) {
    return NextResponse.json({ data: currentJob, error: null });
  }

  let pollResult;
  try {
    pollResult = await pollNvidiaImageEdit(currentJob.nvidia_request_id);
  } catch {
    return NextResponse.json(
      { data: null, error: "Failed to poll AI provider" },
      { status: 502 },
    );
  }

  if (pollResult.status === "Pending") {
    return NextResponse.json({ data: currentJob, error: null });
  }

  if (pollResult.status === "Error") {
    const { data: failedJob, error: updateError } = await db
      .from("edi_ai_edit_jobs")
      .update({
        status: "failed",
        error: pollResult.error ?? "Unknown AI provider error",
      })
      .eq("id", currentJob.id)
      .select()
      .single();

    if (updateError || !failedJob) {
      return NextResponse.json(
        { data: null, error: "Failed to update AI edit job" },
        { status: 500 },
      );
    }
    return NextResponse.json({ data: failedJob, error: null });
  }

  // status === "Ready" — image bytes arrive inline, no download step needed.
  if (!pollResult.imageBase64) {
    return NextResponse.json(
      { data: null, error: "AI provider reported Ready with no result" },
      { status: 502 },
    );
  }

  const outputBuffer = Buffer.from(pollResult.imageBase64, "base64");
  const outputPath = `outputs/${randomUUID()}.jpeg`;
  const { error: uploadError } = await db.storage
    .from(WORKING_BUCKET)
    .upload(outputPath, outputBuffer, {
      contentType: "image/jpeg",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { data: null, error: "Failed to store AI result image" },
      { status: 500 },
    );
  }

  const { data: readyJob, error: readyUpdateError } = await db
    .from("edi_ai_edit_jobs")
    .update({ status: "ready", output_storage_path: outputPath })
    .eq("id", currentJob.id)
    .select()
    .single();

  if (readyUpdateError || !readyJob) {
    return NextResponse.json(
      { data: null, error: "Failed to update AI edit job" },
      { status: 500 },
    );
  }

  return NextResponse.json({ data: readyJob, error: null });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsedId = AiEditJobIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { data: null, error: "Invalid job id" },
      { status: 400 },
    );
  }

  const db = createServiceClient();
  const { data: job, error } = await db
    .from("edi_ai_edit_jobs")
    .update({ status: "discarded" })
    .eq("id", parsedId.data)
    .select()
    .single();

  if (error || !job) {
    return NextResponse.json(
      { data: null, error: "AI edit job not found" },
      { status: 404 },
    );
  }

  return NextResponse.json({ data: job, error: null });
}
