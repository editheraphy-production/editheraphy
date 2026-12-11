// Server-only — never import in client components.
// Black Forest Labs FLUX Kontext Pro client wrapper. Delegates the actual
// submit/poll HTTP calls to the shared @tbc/ai BFL image provider
// (packages/ai/src/providers/image/bfl.ts) — this used to be a hand-rolled
// fetch implementation duplicated byte-for-byte in apps/editheraphy. Same
// public API, same env var (BFL_API_KEY), same wire format — call sites
// need zero changes.

import { submitImage, pollImage } from "@tbc/ai";
import type { ImageJob } from "@tbc/ai";

const BFL_BASE_URL = "https://api.bfl.ai/v1";
const BFL_DEFAULT_MODEL = "flux-kontext-pro";

export function isBflConfigured(): boolean {
  return Boolean(process.env.BFL_API_KEY);
}

/**
 * BFL's polling URL is deterministic from the request id
 * (`https://api.bfl.ai/v1/get_result?id=<id>`), so callers that only have a
 * persisted request id (no separate polling_url column on generation_jobs)
 * can reconstruct it here instead of needing extra storage.
 */
export function buildPollingUrl(requestId: string): string {
  return `${BFL_BASE_URL}/get_result?id=${encodeURIComponent(requestId)}`;
}

export interface CreateKontextEditParams {
  prompt: string;
  inputImageBase64: string;
}

export interface CreateKontextEditResult {
  requestId: string;
  pollingUrl: string;
}

/**
 * Submits an image + prompt to FLUX Kontext Pro for editing. Returns the
 * BFL request id and the polling URL to retrieve the result.
 */
export async function createKontextEdit(
  params: CreateKontextEditParams,
): Promise<CreateKontextEditResult> {
  const job = await submitImage("image_edit", {
    prompt: params.prompt,
    inputImageBase64: params.inputImageBase64,
    outputFormat: "jpeg",
  });
  return { requestId: job.requestId, pollingUrl: job.pollingUrl };
}

export interface PollKontextResult {
  status: "Ready" | "Pending" | "Error";
  sampleUrl?: string;
  error?: string;
}

/**
 * Polls a BFL request's status via its polling URL. On "Ready", sampleUrl
 * points to the generated image — note BFL result URLs expire ~10 minutes
 * after becoming Ready, so callers must download immediately; this wrapper
 * only reports the URL, it does not fetch the image itself.
 */
export async function pollKontextResult(
  pollingUrl: string,
): Promise<PollKontextResult> {
  // requestId is unused by the BFL provider's pollImage (it polls
  // pollingUrl directly), so a placeholder is safe here.
  const job: ImageJob = {
    provider: "bfl",
    model: BFL_DEFAULT_MODEL,
    requestId: "unknown",
    pollingUrl,
  };
  const result = await pollImage(job);

  if (result.status === "ready") {
    return { status: "Ready", sampleUrl: result.imageUrl };
  }
  if (result.status === "failed") {
    return { status: "Error", error: result.error ?? "Unknown BFL error" };
  }
  return { status: "Pending" };
}
