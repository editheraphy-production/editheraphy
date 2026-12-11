import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { AiEditJobIdSchema } from "@/lib/validations/ai-edit";
import { createServiceClient } from "@/lib/supabase-server";
import type { AiEditJob } from "@/types";

const WORKING_BUCKET = "ai-edits";
const DELIVERED_BUCKET = "ai-edits-delivered";
const SUPABASE_PROJECT_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://mukxnxptmlndotqpxdoq.supabase.co";

export async function POST(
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

  if (currentJob.status !== "ready" || !currentJob.output_storage_path) {
    return NextResponse.json(
      { data: null, error: "AI edit job is not ready to accept" },
      { status: 409 },
    );
  }

  const { data: downloaded, error: downloadError } = await db.storage
    .from(WORKING_BUCKET)
    .download(currentJob.output_storage_path);

  if (downloadError || !downloaded) {
    return NextResponse.json(
      { data: null, error: "Failed to download AI edit result" },
      { status: 500 },
    );
  }

  const deliveredPath = `delivered/${randomUUID()}.jpeg`;
  const outputBuffer = Buffer.from(await downloaded.arrayBuffer());

  const { error: uploadError } = await db.storage
    .from(DELIVERED_BUCKET)
    .upload(deliveredPath, outputBuffer, {
      contentType: "image/jpeg",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { data: null, error: "Failed to publish AI edit result" },
      { status: 500 },
    );
  }

  const { data: updatedJob, error: updateError } = await db
    .from("edi_ai_edit_jobs")
    .update({ status: "accepted", output_storage_path: deliveredPath })
    .eq("id", currentJob.id)
    .select()
    .single();

  if (updateError || !updatedJob) {
    return NextResponse.json(
      { data: null, error: "Failed to update AI edit job" },
      { status: 500 },
    );
  }

  const publicUrl = `${SUPABASE_PROJECT_URL}/storage/v1/object/public/${DELIVERED_BUCKET}/${deliveredPath}`;

  if (currentJob.order_id) {
    const { data: orderRow } = await db
      .from("edi_orders")
      .select("delivery_assets")
      .eq("id", currentJob.order_id)
      .single();
    const existing = Array.isArray(orderRow?.delivery_assets)
      ? (orderRow.delivery_assets as string[])
      : [];
    await db
      .from("edi_orders")
      .update({ delivery_assets: [...existing, publicUrl] })
      .eq("id", currentJob.order_id);
  }

  return NextResponse.json({
    data: { job: updatedJob, publicUrl },
    error: null,
  });
}
