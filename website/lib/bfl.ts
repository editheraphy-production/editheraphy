const BFL_BASE_URL = "https://api.bfl.ai/v1";
async function bflRequest(url: string, options: RequestInit = {}) {
  const key = process.env.BFL_API_KEY;
  if (!key) throw new Error("BFL is not configured");
  const response = await fetch(url, {
    ...options,
    headers: { "x-key": key, "Content-Type": "application/json" },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`BFL request failed (${response.status})`);
  return response.json();
}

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
  const result = await bflRequest(`${BFL_BASE_URL}/flux-kontext-pro`, {
    method: "POST",
    body: JSON.stringify({
      prompt: params.prompt,
      input_image: params.inputImageBase64,
      output_format: "jpeg",
    }),
  });
  if (typeof result.id !== "string" || !result.id) {
    throw new Error("BFL response did not include a request ID");
  }
  return { requestId: result.id, pollingUrl: buildPollingUrl(result.id) };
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
  const id = new URL(pollingUrl).searchParams.get("id");
  if (!id) throw new Error("Missing BFL request ID");
  const result = await bflRequest(buildPollingUrl(id));
  if (result.status === "Ready" && typeof result.result?.sample === "string") {
    return { status: "Ready", sampleUrl: result.result.sample };
  }
  if (result.status === "Pending" || result.status === "Processing") {
    return { status: "Pending" };
  }
  return { status: "Error", error: "BFL could not complete the edit" };
}
