import { z } from "zod";
import { AI_EDIT_PRESETS } from "@/lib/ai-edit";

export const AI_EDIT_TYPES = [
  "sky_replacement",
  "twilight_conversion",
] as const;

// "bfl" — Black Forest Labs FLUX Kontext (existing, default). "nvidia" —
// NVIDIA's hosted API (build.nvidia.com / integrate.api.nvidia.com), the
// second provider path. "openai_compatible" — any backend matching OpenAI's
// /images/edits REST shape, the third (synchronous, bring-your-own-endpoint)
// provider path.
export const AI_EDIT_PROVIDERS = [
  "bfl",
  "nvidia",
  "openai_compatible",
] as const;

// Non-file fields of the multipart/form-data POST body for creating a job.
// The image itself is extracted from FormData separately and validated in
// the route against ALLOWED_INPUT_MIME_TYPES / MAX_INPUT_BYTES (lib/ai-edit.ts).
export const CreateAiEditJobSchema = z.object({
  orderId: z.string().uuid().nullable(),
  editType: z.enum(AI_EDIT_TYPES),
  promptOverride: z.string().max(500).optional(),
  preset: z.enum(AI_EDIT_PRESETS).default("standard"),
  provider: z.enum(AI_EDIT_PROVIDERS).default("bfl"),
  // Only meaningful when provider === "nvidia" — when true, a server-side
  // NVIDIA vision agent picks editType/prompt instead of the admin-supplied
  // values. Ignored (treated as manual) on the "bfl" path.
  // Sent as the literal string "true"/"false" via FormData — z.coerce.boolean()
  // would treat the non-empty string "false" as truthy, so match on "true" instead.
  auto: z
    .preprocess((v) => v === "true" || v === true, z.boolean())
    .default(false),
});

export type CreateAiEditJobInput = z.infer<typeof CreateAiEditJobSchema>;

// Accept/GET/DELETE routes only take the :id path param — validated where
// it's extracted from params, using this schema for consistency.
export const AiEditJobIdSchema = z.string().uuid();
