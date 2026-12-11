import { NextResponse } from "next/server";
import { AiEditJobIdSchema } from "@/lib/validations/ai-edit";
import { createServiceClient } from "@/lib/supabase-server";
import type { AiEditJob } from "@/types";

const WORKING_BUCKET = "ai-edits";
const SIGNED_URL_TTL_SECONDS = 300;

/**
 * Admin-only preview for an in-progress AI edit result that still lives in
 * the private "ai-edits" bucket (pre-accept). Signs a short-lived URL for
 * output_storage_path and redirects to it. Once a job is accepted, the
 * result moves to the public "ai-edits-delivered" bucket and this route is
 * no longer needed for that job — see accept/route.ts.
 */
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

  const currentJob = job as AiEditJob | null;
  if (!currentJob || !currentJob.output_storage_path) {
    return NextResponse.json(
      { data: null, error: "AI edit job has no preview image yet" },
      { status: 404 },
    );
  }

  const { data: signed, error: signError } = await db.storage
    .from(WORKING_BUCKET)
    .createSignedUrl(currentJob.output_storage_path, SIGNED_URL_TTL_SECONDS);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { data: null, error: "Failed to sign preview URL" },
      { status: 500 },
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}
