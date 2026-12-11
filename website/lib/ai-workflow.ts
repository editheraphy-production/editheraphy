import "server-only";
import { createHash } from "crypto";
import {
  buildPollingUrl,
  createKontextEdit,
  pollKontextResult,
} from "@/lib/bfl";
import { createNvidiaImageEdit, pollNvidiaImageEdit } from "@/lib/nvidia-image";
import { createOpenAICompatibleImageEdit } from "@/lib/openai-compatible-image";

export const EXTERIOR_REMOVAL_TEMPLATE = {
  version: "object_removal_exterior@1.0.0",
  text: "Remove only the explicitly identified objects from this exterior real-estate photograph. Reconstruct occluded architecture, landscaping, ground, reflections, and shadows naturally. Preserve camera geometry, building lines, permanent fixtures, vegetation, lighting, color balance, and every object not named for removal. Do not crop, add objects, or alter the sky. Produce a photorealistic MLS-ready result.",
} as const;

export function compileExteriorRemovalPrompt(input: {
  removalInstructions: string;
  stylePreset?: string;
  styleNotes?: string;
}): string {
  return [
    EXTERIOR_REMOVAL_TEMPLATE.text,
    `EDITOR REMOVAL INSTRUCTIONS: ${input.removalInstructions.trim()}`,
    input.stylePreset
      ? `CLIENT STYLE PRESET: ${input.stylePreset.trim()}`
      : null,
    input.styleNotes ? `CLIENT STYLE NOTES: ${input.styleNotes.trim()}` : null,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function sha256(value: Uint8Array | string): string {
  return createHash("sha256").update(value).digest("hex");
}

export interface ImageEditProvider {
  readonly name: "bfl" | "nvidia" | "openai_compatible";
  readonly model: string;
  submit(input: {
    prompt: string;
    imageBase64: string;
    mimeType: string;
  }): Promise<
    | { kind: "async"; requestId: string }
    | { kind: "complete"; imageBase64: string }
  >;
  poll?(
    requestId: string,
  ): Promise<{ kind: "pending" } | { kind: "complete"; imageBase64: string }>;
}

export function getImageEditProvider(
  name: ImageEditProvider["name"],
): ImageEditProvider {
  if (name === "nvidia")
    return {
      name,
      model:
        process.env.NVIDIA_IMAGE_MODEL ??
        "black-forest-labs/flux.1-kontext-dev",
      async submit(input) {
        const result = await createNvidiaImageEdit({
          prompt: input.prompt,
          inputImageBase64: input.imageBase64,
        });
        return result.status === "Ready"
          ? { kind: "complete", imageBase64: result.imageBase64! }
          : { kind: "async", requestId: result.requestId! };
      },
      async poll(requestId) {
        const result = await pollNvidiaImageEdit(requestId);
        if (result.status === "Error")
          throw new Error(result.error ?? "NVIDIA job failed");
        return result.status === "Ready"
          ? { kind: "complete", imageBase64: result.imageBase64! }
          : { kind: "pending" };
      },
    };
  if (name === "openai_compatible")
    return {
      name,
      model: process.env.OPENAI_COMPATIBLE_IMAGE_MODEL ?? "unconfigured",
      async submit(input) {
        const result = await createOpenAICompatibleImageEdit({
          prompt: input.prompt,
          inputImageBase64: input.imageBase64,
          mimeType: input.mimeType,
        });
        return { kind: "complete", imageBase64: result.imageBase64 };
      },
    };
  return {
    name: "bfl",
    model: "flux-kontext-pro",
    async submit(input) {
      const result = await createKontextEdit({
        prompt: input.prompt,
        inputImageBase64: input.imageBase64,
      });
      return { kind: "async", requestId: result.requestId };
    },
    async poll(requestId) {
      const result = await pollKontextResult(buildPollingUrl(requestId));
      if (result.status === "Error")
        throw new Error(result.error ?? "BFL job failed");
      if (result.status === "Pending") return { kind: "pending" };
      const response = await fetch(result.sampleUrl!, {
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error("Could not download provider output");
      return {
        kind: "complete",
        imageBase64: Buffer.from(await response.arrayBuffer()).toString(
          "base64",
        ),
      };
    },
  };
}

export function buildIdempotencyKey(input: {
  checksum: string;
  templateVersion: string;
  provider: string;
  model: string;
  parameters: unknown;
}): string {
  return sha256(JSON.stringify(input));
}
