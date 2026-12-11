// Server-only — internal helper used by lib/nvidia-agent.ts. Not a public
// lib module — underscore prefix signals "implementation detail of the
// NVIDIA agent client."
//
// As of the 2026-07-31 nvidia-image.ts rewrite, lib/nvidia-image.ts no
// longer uses this helper — its image-edit call moved to the
// @ai-sdk/openai-compatible SDK client (matching lib/openai-compatible-image.ts)
// once NVIDIA's docs confirmed the image-edit endpoint is OpenAI-compatible,
// not the bespoke NVCF-style shape this retry/backoff helper was written
// for. lib/nvidia-agent.ts's vision-chat call is a well-established
// OpenAI-compatible chat-completions shape (not flagged as unverified in the
// original research), so it still uses this helper directly.
//
// Reimplements the proven retry/backoff/timeout pattern from
// packages/mcp-nvidia-build/src/client.ts locally — editheraphy must not
// depend on that package as a cross-package import.

const TIMEOUT_MS = 30_000;
const MAX_RETRIES = 2;
const RETRYABLE_STATUS = new Set([429, 502, 503, 504]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetches a NVIDIA-hosted endpoint with Bearer auth, retrying 429/502/503/504
 * with exponential backoff and aborting any single attempt after 30s. Always
 * returns the final Response (even non-ok) so callers decide how to surface
 * the failure — never swallows, never resolves silently on error.
 */
export async function nvidiaFetchWithRetry(
  url: string,
  apiKey: string,
  init: { method: "GET" | "POST"; body?: unknown },
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        method: init.method,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: init.body ? JSON.stringify(init.body) : undefined,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (RETRYABLE_STATUS.has(response.status) && attempt < MAX_RETRIES) {
        lastError = new Error(`${response.status} ${response.statusText}`);
        await sleep(2 ** attempt * 500);
        continue;
      }
      return response;
    } catch (err) {
      clearTimeout(timeout);
      lastError = err;
      if (attempt === MAX_RETRIES) break;
      await sleep(2 ** attempt * 500);
    }
  }

  const reason =
    lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(
    `NVIDIA API request to ${url} failed after ${MAX_RETRIES + 1} attempt(s): ${reason}`,
  );
}
