import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import {
  AI_EDIT_TYPES,
  CreateAiEditJobSchema,
} from "@/lib/validations/ai-edit";
import {
  ALLOWED_INPUT_MIME_TYPES,
  MAX_INPUT_BYTES,
  ESTIMATED_COST_CENTS_PER_EDIT,
  detectAllowedInputMimeType,
  resolveAiEditPrompt,
} from "@/lib/ai-edit";
import { createKontextEdit, isBflConfigured } from "@/lib/bfl";
import {
  createMockAiEditOutput,
  isMockAiEditEnabled,
} from "@/lib/mock-ai-edit";
import { isAdminAiEditConfigured } from "@/lib/ai-edit-config";
import { isNvidiaConfigured } from "@/lib/nvidia-image";
import { runNvidiaEditAgent } from "@/lib/nvidia-agent";
import {
  isOpenAICompatibleConfigured,
  createOpenAICompatibleImageEdit,
} from "@/lib/openai-compatible-image";
import { createServiceClient } from "@/lib/supabase-server";
import type { AiEditJob, AiEditTriggeredBy } from "@/types";

const INPUT_BUCKET = "ai-edits";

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

export async function POST(req: Request) {
  const mockMode = isMockAiEditEnabled();

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { data: null, error: "Expected multipart/form-data body" },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { data: null, error: 'Missing required file field "file"' },
      { status: 400 },
    );
  }

  const rawOrderId = formData.get("orderId");
  const parsed = CreateAiEditJobSchema.safeParse({
    orderId: rawOrderId === "" || rawOrderId === null ? null : rawOrderId,
    editType: formData.get("editType"),
    promptOverride: formData.get("promptOverride") ?? undefined,
    preset: formData.get("preset") ?? undefined,
    provider: formData.get("provider") ?? undefined,
    auto: formData.get("auto") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.flatten() },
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
        data: null,
        error: `Unsupported file type "${file.type}". Allowed: ${ALLOWED_INPUT_MIME_TYPES.join(", ")}`,
      },
      { status: 400 },
    );
  }

  if (file.size > MAX_INPUT_BYTES) {
    return NextResponse.json(
      {
        data: null,
        error: `File too large (${file.size} bytes). Max ${MAX_INPUT_BYTES} bytes.`,
      },
      { status: 400 },
    );
  }

  const { orderId, editType, promptOverride, preset, provider, auto } =
    parsed.data;

  if (
    (provider === "nvidia" || provider === "openai_compatible") &&
    process.env.AI_DEV_PROVIDERS !== "true"
  ) {
    return NextResponse.json(
      { data: null, error: "Provider not enabled in production" },
      { status: 403 },
    );
  }

  if (provider === "nvidia") {
    return handleNvidiaCreate({
      file,
      orderId,
      editType,
      promptOverride,
      preset,
      auto,
    });
  }

  if (provider === "openai_compatible") {
    return handleOpenAICompatibleCreate({
      file,
      orderId,
      editType,
      promptOverride,
      preset,
    });
  }

  // provider === "bfl" — real BFL by default, or local/non-production mock mode.
  if (!isAdminAiEditConfigured()) {
    return NextResponse.json(
      { data: null, error: "AI editing not configured" },
      { status: 503 },
    );
  }

  const prompt = resolveAiEditPrompt(editType, promptOverride, preset);
  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const detectedMimeType = detectAllowedInputMimeType(fileBuffer);

  if (detectedMimeType !== file.type) {
    return NextResponse.json(
      {
        data: null,
        error: "Uploaded file content does not match its image type",
      },
      { status: 400 },
    );
  }

  if (mockMode) {
    const now = new Date().toISOString();
    const mockOutput = createMockAiEditOutput({
      editType,
      preset,
      inputImageBase64: fileBuffer.toString("base64"),
      mimeType: file.type,
    });
    const mockJob: AiEditJob = {
      id: randomUUID(),
      created_at: now,
      updated_at: now,
      order_id: orderId,
      edit_type: editType,
      status: "ready",
      prompt,
      input_storage_path: null,
      output_storage_path: null,
      bfl_request_id: null,
      cost_cents: 0,
      error: null,
      provider: "bfl",
      triggered_by: "admin_manual",
      nvidia_request_id: null,
    };

    return NextResponse.json(
      {
        data: mockJob,
        error: null,
        previewUrl: `data:${mockOutput.contentType};base64,${mockOutput.outputBuffer.toString("base64")}`,
      },
      { status: 201 },
    );
  }

  const fileId = randomUUID();
  const inputPath = `inputs/${fileId}.${extensionForMimeType(file.type)}`;

  const db = createServiceClient();

  const { error: uploadError } = await db.storage
    .from(INPUT_BUCKET)
    .upload(inputPath, fileBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { data: null, error: "Failed to upload input image" },
      { status: 500 },
    );
  }

  const { data: job, error: insertError } = await db
    .from("edi_ai_edit_jobs")
    .insert({
      order_id: orderId,
      edit_type: editType,
      status: "pending",
      prompt,
      input_storage_path: inputPath,
      cost_cents: ESTIMATED_COST_CENTS_PER_EDIT,
    })
    .select()
    .single();

  if (insertError || !job) {
    return NextResponse.json(
      { data: null, error: "Failed to create AI edit job" },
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
      .from("edi_ai_edit_jobs")
      .update({ status: "failed", error: "Failed to submit job to BFL" })
      .eq("id", job.id);
    return NextResponse.json(
      { data: null, error: "Failed to submit job to AI provider" },
      { status: 502 },
    );
  }

  const { data: updatedJob, error: updateError } = await db
    .from("edi_ai_edit_jobs")
    .update({
      status: "processing",
      bfl_request_id: bflResult.requestId,
    })
    .eq("id", job.id)
    .select()
    .single();

  if (updateError || !updatedJob) {
    return NextResponse.json(
      { data: null, error: "Failed to update AI edit job" },
      { status: 500 },
    );
  }

  return NextResponse.json({ data: updatedJob, error: null }, { status: 201 });
}

interface HandleNvidiaCreateArgs {
  file: File;
  orderId: string | null;
  editType: (typeof AI_EDIT_TYPES)[number];
  promptOverride: string | undefined;
  preset: (typeof import("@/lib/ai-edit").AI_EDIT_PRESETS)[number];
  auto: boolean;
}

/**
 * provider === "nvidia" branch of POST.
 *
 * As of 2026-07-31 (see lib/nvidia-image.ts header for the full
 * investigation), NVIDIA has no confirmed reachable pixel-edit endpoint —
 * only the vision-language decision agent (lib/nvidia-agent.ts) is verified
 * to work. So `auto: false` (manual NVIDIA pixel edit, no agent) has no
 * working execution path and returns 503. `auto: true` still runs the real
 * NVIDIA agent to pick editType/prompt, but the actual edit is executed by
 * lib/bfl.ts's createKontextEdit — the same proven client the default "bfl"
 * provider above uses. The job is recorded with `provider: "bfl"` (that's
 * what actually ran) and `triggered_by: "nvidia_agent"` (edi_ai_edit_jobs
 * already had this column precisely for this decoupling), so the GET poll
 * route's existing, unmodified `provider === "bfl"` branch handles it —
 * no changes needed there.
 */
async function handleNvidiaCreate({
  file,
  orderId,
  editType: manualEditType,
  promptOverride,
  preset,
  auto,
}: HandleNvidiaCreateArgs): Promise<NextResponse> {
  if (!isNvidiaConfigured()) {
    return NextResponse.json(
      { data: null, error: "AI editing (NVIDIA) not configured" },
      { status: 503 },
    );
  }

  if (!auto) {
    return NextResponse.json(
      {
        data: null,
        error:
          "Manual NVIDIA pixel edits are not available: NVIDIA's hosted catalog has no confirmed " +
          'image-edit endpoint (see lib/nvidia-image.ts). Use provider "bfl" directly, or ' +
          'provider "nvidia" with auto: true (NVIDIA agent picks the edit, BFL executes it).',
      },
      { status: 503 },
    );
  }

  if (!isBflConfigured()) {
    return NextResponse.json(
      {
        data: null,
        error:
          "Auto mode needs BFL configured to execute the edit the NVIDIA agent selects " +
          "(BFL_API_KEY is not set)",
      },
      { status: 503 },
    );
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const detectedMimeType = detectAllowedInputMimeType(fileBuffer);

  if (detectedMimeType !== file.type) {
    return NextResponse.json(
      {
        data: null,
        error: "Uploaded file content does not match its image type",
      },
      { status: 400 },
    );
  }
  const db = createServiceClient();

  let serviceTypes: string[] = [];
  if (orderId) {
    const { data: orderItems } = await db
      .from("edi_order_items")
      .select("service_type")
      .eq("order_id", orderId);
    serviceTypes = (orderItems ?? []).map((item) => item.service_type);
  }

  let editType: (typeof AI_EDIT_TYPES)[number];
  let prompt: string;
  const triggeredBy: AiEditTriggeredBy = "nvidia_agent";

  try {
    const agentResult = await runNvidiaEditAgent({
      imageBase64: fileBuffer.toString("base64"),
      mimeType: file.type,
      serviceTypes,
      allowedEditTypes: AI_EDIT_TYPES,
    });
    editType = agentResult.editType;
    prompt = agentResult.prompt;
  } catch (err) {
    return NextResponse.json(
      {
        data: null,
        error: `Failed to run NVIDIA edit agent: ${err instanceof Error ? err.message : String(err)}`,
      },
      { status: 502 },
    );
  }

  // manualEditType/promptOverride/preset are accepted by the schema for
  // symmetry with the other providers but unused on this path — the agent
  // owns editType/prompt selection whenever auto is true.
  void manualEditType;
  void promptOverride;
  void preset;

  const fileId = randomUUID();
  const inputPath = `inputs/${fileId}.${extensionForMimeType(file.type)}`;

  const { error: uploadError } = await db.storage
    .from(INPUT_BUCKET)
    .upload(inputPath, fileBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { data: null, error: "Failed to upload input image" },
      { status: 500 },
    );
  }

  const { data: job, error: insertError } = await db
    .from("edi_ai_edit_jobs")
    .insert({
      order_id: orderId,
      edit_type: editType,
      status: "pending",
      prompt,
      input_storage_path: inputPath,
      cost_cents: ESTIMATED_COST_CENTS_PER_EDIT,
      provider: "bfl",
      triggered_by: triggeredBy,
    })
    .select()
    .single();

  if (insertError || !job) {
    return NextResponse.json(
      { data: null, error: "Failed to create AI edit job" },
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
      .from("edi_ai_edit_jobs")
      .update({
        status: "failed",
        error: "Failed to submit NVIDIA-agent-selected edit to BFL",
      })
      .eq("id", job.id);
    return NextResponse.json(
      { data: null, error: "Failed to submit job to AI provider" },
      { status: 502 },
    );
  }

  const { data: updatedJob, error: updateError } = await db
    .from("edi_ai_edit_jobs")
    .update({
      status: "processing",
      bfl_request_id: bflResult.requestId,
    })
    .eq("id", job.id)
    .select()
    .single();

  if (updateError || !updatedJob) {
    return NextResponse.json(
      { data: null, error: "Failed to update AI edit job" },
      { status: 500 },
    );
  }

  return NextResponse.json({ data: updatedJob, error: null }, { status: 201 });
}

interface HandleOpenAICompatibleCreateArgs {
  file: File;
  orderId: string | null;
  editType: (typeof AI_EDIT_TYPES)[number];
  promptOverride: string | undefined;
  preset: (typeof import("@/lib/ai-edit").AI_EDIT_PRESETS)[number];
}

/**
 * provider === "openai_compatible" branch of POST. Every backend matching
 * OpenAI's /images/edits shape returns the edited image inline in one HTTP
 * call, so — unlike the BFL and NVIDIA-async paths — this never leaves a job
 * in "processing"; it resolves directly to "ready" or "failed". No auto mode
 * for this provider (that's an NVIDIA-agent-specific feature).
 */
async function handleOpenAICompatibleCreate({
  file,
  orderId,
  editType,
  promptOverride,
  preset,
}: HandleOpenAICompatibleCreateArgs): Promise<NextResponse> {
  if (!isOpenAICompatibleConfigured()) {
    return NextResponse.json(
      { data: null, error: "AI editing (OpenAI-compatible) not configured" },
      { status: 503 },
    );
  }

  const prompt = resolveAiEditPrompt(editType, promptOverride, preset);
  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const detectedMimeType = detectAllowedInputMimeType(fileBuffer);

  if (detectedMimeType !== file.type) {
    return NextResponse.json(
      {
        data: null,
        error: "Uploaded file content does not match its image type",
      },
      { status: 400 },
    );
  }
  const fileId = randomUUID();
  const inputPath = `inputs/${fileId}.${extensionForMimeType(file.type)}`;

  const db = createServiceClient();

  const { error: uploadError } = await db.storage
    .from(INPUT_BUCKET)
    .upload(inputPath, fileBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { data: null, error: "Failed to upload input image" },
      { status: 500 },
    );
  }

  const { data: job, error: insertError } = await db
    .from("edi_ai_edit_jobs")
    .insert({
      order_id: orderId,
      edit_type: editType,
      status: "pending",
      prompt,
      input_storage_path: inputPath,
      cost_cents: ESTIMATED_COST_CENTS_PER_EDIT,
      provider: "openai_compatible",
    })
    .select()
    .single();

  if (insertError || !job) {
    return NextResponse.json(
      { data: null, error: "Failed to create AI edit job" },
      { status: 500 },
    );
  }

  let result;
  try {
    result = await createOpenAICompatibleImageEdit({
      prompt,
      inputImageBase64: fileBuffer.toString("base64"),
      mimeType: file.type,
    });
  } catch (err) {
    await db
      .from("edi_ai_edit_jobs")
      .update({
        status: "failed",
        error: `Failed to submit job to OpenAI-compatible provider: ${err instanceof Error ? err.message : String(err)}`,
      })
      .eq("id", job.id);
    return NextResponse.json(
      { data: null, error: "Failed to submit job to AI provider" },
      { status: 502 },
    );
  }

  const outputBuffer = Buffer.from(result.imageBase64, "base64");
  const outputPath = `outputs/${randomUUID()}.jpeg`;

  const { error: outputUploadError } = await db.storage
    .from(INPUT_BUCKET)
    .upload(outputPath, outputBuffer, {
      contentType: "image/jpeg",
      upsert: false,
    });

  if (outputUploadError) {
    await db
      .from("edi_ai_edit_jobs")
      .update({ status: "failed", error: "Failed to store AI result image" })
      .eq("id", job.id);
    return NextResponse.json(
      { data: null, error: "Failed to store AI result image" },
      { status: 500 },
    );
  }

  const { data: readyJob, error: readyUpdateError } = await db
    .from("edi_ai_edit_jobs")
    .update({ status: "ready", output_storage_path: outputPath })
    .eq("id", job.id)
    .select()
    .single();

  if (readyUpdateError || !readyJob) {
    return NextResponse.json(
      { data: null, error: "Failed to update AI edit job" },
      { status: 500 },
    );
  }

  return NextResponse.json({ data: readyJob, error: null }, { status: 201 });
}
