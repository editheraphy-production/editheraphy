// Server-only — never import in client components.
// Generic OpenAI-compatible image-edit client wrapper — the third AI-edit
// provider path, alongside lib/bfl.ts and lib/nvidia-image.ts. Lazy config
// check mirrors both: never read process.env.OPENAI_COMPATIBLE_* at module
// load, only inside functions, so the app doesn't crash at build or boot
// time when unset.
//
// Unlike BFL (always async, polling URL) and NVIDIA (defensively handles
// sync-or-async), every backend matching OpenAI's /images/edits shape
// returns the edited image inline in the same HTTP response — there is no
// polling step for this provider.

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export function isOpenAICompatibleConfigured(): boolean {
  return Boolean(
    process.env.OPENAI_COMPATIBLE_API_KEY &&
    process.env.OPENAI_COMPATIBLE_BASE_URL &&
    process.env.OPENAI_COMPATIBLE_IMAGE_MODEL,
  );
}

function getConfig(): { apiKey: string; baseURL: string; model: string } {
  const apiKey = process.env.OPENAI_COMPATIBLE_API_KEY;
  const baseURL = process.env.OPENAI_COMPATIBLE_BASE_URL;
  const model = process.env.OPENAI_COMPATIBLE_IMAGE_MODEL;
  if (!apiKey || !baseURL || !model) {
    // Defense in depth — callers must check isOpenAICompatibleConfigured()
    // first and return a 503 before ever reaching here.
    throw new Error("OPENAI_COMPATIBLE_* env vars are not fully configured");
  }
  return { apiKey, baseURL, model };
}

export interface CreateOpenAICompatibleEditParams {
  prompt: string;
  inputImageBase64: string;
  mimeType: string;
}

export interface CreateOpenAICompatibleEditResult {
  imageBase64: string;
}

/**
 * Submits an image + prompt to a generic OpenAI-compatible /images/edits
 * endpoint. The call is synchronous — the edited image comes back inline in
 * the same response, so (unlike BFL/NVIDIA) there is no separate poll step.
 */
export async function createOpenAICompatibleImageEdit(
  params: CreateOpenAICompatibleEditParams,
): Promise<CreateOpenAICompatibleEditResult> {
  const { apiKey, baseURL, model } = getConfig();

  const provider = createOpenAICompatible({
    name: "editheraphy-openai-compatible",
    apiKey,
    baseURL,
  });

  const { images } = await provider.imageModel(model).doGenerate({
    prompt: params.prompt,
    n: 1,
    size: undefined,
    aspectRatio: undefined,
    seed: undefined,
    files: [
      {
        type: "file",
        mediaType: params.mimeType,
        data: params.inputImageBase64,
      },
    ],
    mask: undefined,
    providerOptions: {},
  });

  const image = images[0];
  if (!image) {
    throw new Error("OpenAI-compatible image edit returned no image data");
  }

  const imageBase64 =
    typeof image === "string" ? image : Buffer.from(image).toString("base64");

  return { imageBase64 };
}
