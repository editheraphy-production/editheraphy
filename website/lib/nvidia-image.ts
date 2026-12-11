// Server-only — never import in client components.
// NVIDIA hosted API (build.nvidia.com) image-edit client — status as of the
// 2026-07-31 live-key verification pass: NVIDIA does NOT expose a working,
// reachable image-pixel-edit endpoint for this app to call. See below.
//
// TIMELINE OF THIS FILE'S TWO WRONG GUESSES, CORRECTED WITH A LIVE KEY:
//
// 1. Original implementation guessed an NVCF-style shape — POST
//    {base}/genai/{model} at ai.api.nvidia.com, raw base64 `image` field,
//    bespoke async poll — because NVIDIA's docs 403'd automated fetch and no
//    live key was available. Marked "unverified" throughout.
//
// 2. A same-day "hardening" pass replaced that with a call through
//    @ai-sdk/openai-compatible's imageModel().doGenerate() at
//    https://integrate.api.nvidia.com/v1, based on
//    https://docs.nvidia.com/nim/visual-genai/latest/api/openai-image-editing.html
//    documenting an OpenAI-compatible /images/edits shape for
//    flux.1-kontext-dev. This was ALSO wrong: that doc page is for NVIDIA's
//    *self-hosted* NIM container product (you deploy your own instance, e.g.
//    at http://localhost:8000/v1/images/edits) — a different product from
//    the shared hosted catalog (integrate.api.nvidia.com /
//    ai.api.nvidia.com) this app actually calls.
//
// 3. Live verification with a real NVIDIA_API_KEY (2026-07-31) disproved
//    guess #2 directly: `GET https://integrate.api.nvidia.com/v1/models`
//    returns 102 models and NONE of them are flux/kontext/image models, and
//    `POST https://integrate.api.nvidia.com/v1/images/edits` returns a flat
//    404. This matches this repo's own prior research
//    (packages/mcp-nvidia-build/README.md, written independently before this
//    file existed): "NVIDIA's FLUX-based image-generation NIMs ... use
//    non-chat API shapes" — i.e. NOT on the OpenAI-compatible chat/images
//    surface at all. The real mechanism is almost certainly NVIDIA Cloud
//    Functions (NVCF) at ai.api.nvidia.com / api.nvcf.nvidia.com — closer to
//    guess #1's instinct — but this sandbox's network could not reach either
//    host to confirm the exact shape (only integrate.api.nvidia.com was
//    reachable; even generic sites like google.com were not, indicating a
//    sandbox egress allowlist rather than those hosts being genuinely down).
//
// DECISION: rather than ship a third unverified guess, this file no longer
// attempts the NVIDIA pixel-edit call at all. app/api/admin/ai-edits/route.ts
// now executes the *pixel edit* through the already-proven lib/bfl.ts client
// whenever the NVIDIA agent (lib/nvidia-agent.ts, confirmed working live —
// see runNvidiaEditAgent) picks the editType/prompt (`auto: true`) — the
// edi_ai_edit_jobs schema already had a `triggered_by: "nvidia_agent"` column
// independent of `provider` for exactly this pattern. NVIDIA is still doing
// real, useful, verified work (the vision-language decision step); it is
// just no longer also asked to perform an image edit whose real API shape
// nobody in this repo has been able to reach and confirm.
//
// If a future session gets network access to ai.api.nvidia.com or
// api.nvcf.nvidia.com (or the NVIDIA API docs render without 403ing) and
// wants to revive a direct NVIDIA pixel-edit path, start from NVIDIA Cloud
// Functions' documented pattern (POST to an invocation endpoint tied to a
// function ID, 202 + poll on a status endpoint) rather than either guess
// above — do not re-attempt the OpenAI-compatible shape at
// integrate.api.nvidia.com; that is now confirmed closed off, not just
// unverified.

// No import needed: this file intentionally does not call any NVIDIA image
// API right now — see the module header for why.

export function isNvidiaConfigured(): boolean {
  // Still gates lib/nvidia-agent.ts's decision step (proven working live
  // against integrate.api.nvidia.com/v1/chat/completions) — NOT a promise
  // that pixel editing works. app/api/admin/ai-edits/route.ts routes the
  // actual pixel edit through lib/bfl.ts when the agent is used; see this
  // file's header.
  return Boolean(process.env.NVIDIA_API_KEY);
}

export interface CreateNvidiaEditParams {
  prompt: string;
  inputImageBase64: string;
}

export interface CreateNvidiaEditResult {
  status: "Ready" | "Pending";
  imageBase64?: string;
  requestId?: string;
}

/**
 * Intentionally not implemented — see this file's header for the full
 * investigation. NVIDIA's hosted catalog does not expose the pixel-edit call
 * on any endpoint this repo has been able to reach and confirm. Callers
 * should not use this function; app/api/admin/ai-edits/route.ts's
 * handleNvidiaCreate executes the actual edit via lib/bfl.ts's
 * createKontextEdit instead, keeping NVIDIA scoped to the decision-agent step
 * (lib/nvidia-agent.ts) it has actually been verified to do well.
 */
export async function createNvidiaImageEdit(
  _params: CreateNvidiaEditParams,
): Promise<CreateNvidiaEditResult> {
  throw new Error(
    "createNvidiaImageEdit is not implemented: NVIDIA's hosted catalog has no confirmed " +
      "pixel-edit endpoint reachable from this repo (see lib/nvidia-image.ts header for the " +
      "investigation). Use lib/bfl.ts's createKontextEdit for the actual edit — " +
      "app/api/admin/ai-edits/route.ts already does this when the NVIDIA agent picks the prompt.",
  );
}

export interface PollNvidiaResult {
  status: "Ready" | "Pending" | "Error";
  imageBase64?: string;
  error?: string;
}

/**
 * Unreachable in practice — createNvidiaImageEdit above always throws rather
 * than returning "Pending", so app/api/admin/ai-edits/[id]/route.ts never
 * calls this. Kept only so the (now unused) provider === "nvidia" poll branch
 * fails loudly instead of silently, if it's ever exercised again.
 */
export async function pollNvidiaImageEdit(
  requestId: string,
): Promise<PollNvidiaResult> {
  throw new Error(
    `pollNvidiaImageEdit(${requestId}) was called, but there is no working NVIDIA pixel-edit ` +
      "implementation to poll — see lib/nvidia-image.ts header.",
  );
}
