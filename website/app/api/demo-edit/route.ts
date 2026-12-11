import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { DemoEditCreateSchema } from "@/lib/validations/demo-edit";
import {
  ALLOWED_INPUT_MIME_TYPES,
  MAX_INPUT_BYTES,
  ESTIMATED_COST_CENTS_PER_EDIT,
  detectAllowedInputMimeType,
  resolveAiEditPrompt,
} from "@/lib/ai-edit";
import { createKontextEdit } from "@/lib/bfl";
import {
  createMockAiEditOutput,
  isMockAiEditEnabled,
} from "@/lib/mock-ai-edit";
import {
  hashClientIp,
  assertDemoQuota,
  DemoQuotaExceededError,
} from "@/lib/rate-limit";
import { isPublicDemoConfigured } from "@/lib/ai-edit-config";
import { createServiceClient } from "@/lib/supabase-server";

// Public, anonymous "try the AI editor" homepage demo. No auth, no session,
// no provider choice (BFL only, by design) — mirrors the BFL path of
// app/api/admin/ai-edits/route.ts but against demo_edit_jobs/demo-edits
// instead of ai_edit_jobs/ai-edits, and with IP-based rate limiting since
// there is no admin session to gate access.

const DEMO_BUCKET = "demo-edits";

function extensionForMimeType(mimeType: string): string {
  switch (mimeType) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "jpg";
  }
}

function resolveClientIp(req: Request): string | null {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  return req.headers.get("x-real-ip")?.trim() || null;
}

export async function POST(req: Request) {
  const mockMode = isMockAiEditEnabled();

  if (!isPublicDemoConfigured()) {
    return NextResponse.json({ error: "demo_unavailable" }, { status: 503 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data body" },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: 'Missing required file field "file"' },
      { status: 400 },
    );
  }

  const parsed = DemoEditCreateSchema.safeParse({
    editType: formData.get("editType"),
    preset: formData.get("preset") ?? "standard",
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (
    !ALLOWED_INPUT_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_INPUT_MIME_TYPES)[number],
    )
  ) {
    return NextResponse.json(
      {
        error: `Unsupported file type "${file.type}". Allowed: ${ALLOWED_INPUT_MIME_TYPES.join(", ")}`,
      },
      { status: 400 },
    );
  }

  if (file.size > MAX_INPUT_BYTES) {
    return NextResponse.json(
      {
        error: `File too large (${file.size} bytes). Max ${MAX_INPUT_BYTES} bytes.`,
      },
      { status: 400 },
    );
  }

  const { editType, preset } = parsed.data;
  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const detectedMimeType = detectAllowedInputMimeType(fileBuffer);

  if (detectedMimeType !== file.type) {
    return NextResponse.json(
      { error: "Uploaded file content does not match its image type" },
      { status: 400 },
    );
  }

  if (mockMode) {
    const inputImageBase64 = fileBuffer.toString("base64");
    const mockOutput = createMockAiEditOutput({
      editType,
      preset,
      inputImageBase64,
      mimeType: file.type,
    });

    return NextResponse.json({
      status: "ready",
      beforeUrl: `data:${file.type};base64,${inputImageBase64}`,
      afterUrl: `data:${mockOutput.contentType};base64,${mockOutput.outputBuffer.toString("base64")}`,
    });
  }

  const clientIp = resolveClientIp(req);
  if (!clientIp) {
    // No x-forwarded-for/x-real-ip header at all — refuse rather than
    // bucketing unknown-origin requests into one shared quota slot.
    return NextResponse.json(
      { error: "Unable to verify request origin" },
      { status: 400 },
    );
  }

  let ipHash: string;
  try {
    ipHash = hashClientIp(clientIp);
  } catch {
    // DEMO_IP_SALT missing — fail closed, never hash with a predictable salt.
    return NextResponse.json({ error: "demo_unavailable" }, { status: 503 });
  }

  try {
    await assertDemoQuota(ipHash);
  } catch (err) {
    if (err instanceof DemoQuotaExceededError) {
      return NextResponse.json(
        { error: "quota_exceeded", scope: err.scope },
        { status: 429 },
      );
    }
    return NextResponse.json(
      { error: "Failed to check demo quota" },
      { status: 500 },
    );
  }

  const prompt = resolveAiEditPrompt(editType, undefined, preset);
  const fileId = randomUUID();
  const inputPath = `inputs/${fileId}.${extensionForMimeType(file.type)}`;

  const db = createServiceClient();

  const { error: uploadError } = await db.storage
    .from(DEMO_BUCKET)
    .upload(inputPath, fileBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Failed to upload input image" },
      { status: 500 },
    );
  }

  const { data: job, error: insertError } = await db
    .from("edi_demo_edit_jobs")
    .insert({
      edit_type: editType,
      status: "pending",
      prompt,
      input_storage_path: inputPath,
      client_ip_hash: ipHash,
      cost_cents: ESTIMATED_COST_CENTS_PER_EDIT,
    })
    .select()
    .single();

  if (insertError || !job) {
    return NextResponse.json(
      { error: "Failed to create demo edit job" },
      { status: 500 },
    );
  }

  let bflResult;
  try {
    bflResult = await createKontextEdit({
      prompt,
      inputImageBase64: fileBuffer.toString("base64"),
    });
  } catch {
    await db
      .from("edi_demo_edit_jobs")
      .update({ status: "failed", error: "Failed to submit job to BFL" })
      .eq("id", job.id);
    return NextResponse.json(
      { error: "Failed to submit job to AI provider" },
      { status: 502 },
    );
  }

  const { error: updateError } = await db
    .from("edi_demo_edit_jobs")
    .update({
      status: "processing",
      bfl_request_id: bflResult.requestId,
    })
    .eq("id", job.id);

  if (updateError) {
    return NextResponse.json(
      { error: "Failed to update demo edit job" },
      { status: 500 },
    );
  }

  return NextResponse.json(
    { id: job.id, status: "processing" },
    { status: 202 },
  );
}
