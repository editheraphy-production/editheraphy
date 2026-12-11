import type { AiEditType } from "@/types";

/**
 * Pure logic for the AI-assisted listing photo editor. No I/O here —
 * network calls live in lib/bfl.ts, DB/storage calls live in the route
 * handlers under app/api/admin/ai-edits/.
 */

export const ALLOWED_INPUT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const AI_EDIT_PRESETS = ["subtle", "standard", "dramatic"] as const;
export type AiEditPreset = (typeof AI_EDIT_PRESETS)[number];

export const PRESET_LABELS: Record<AiEditPreset, string> = {
  subtle: "Subtle (MLS-safe)",
  standard: "Standard",
  dramatic: "Dramatic",
};

// 10MB — generous for Lightroom-exported listing JPEGs, not RAW files.
export const MAX_INPUT_BYTES = 10 * 1024 * 1024;

export const ESTIMATED_COST_CENTS_PER_EDIT = 5;

const MIN_PROMPT_OVERRIDE_LENGTH = 10;

export function detectAllowedInputMimeType(
  bytes: Uint8Array,
): (typeof ALLOWED_INPUT_MIME_TYPES)[number] | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

const BASE_PROMPTS: Record<AiEditType, string> = {
  sky_replacement:
    "Replace the sky in this real estate exterior photo with a realistic sky. Match lighting, color temperature, and shadow direction. Keep all architectural elements, foliage, and foreground untouched. Photorealistic MLS listing quality.",
  twilight_conversion:
    "Convert this daytime real estate exterior into a warm dusk/twilight scene with golden-hour sky, warm interior window glow, and realistic ambient lighting. Keep structure and landscaping unchanged. Photorealistic MLS listing quality.",
};

const PRESET_MODIFIERS: Record<AiEditPreset, string> = {
  subtle:
    "Use conservative, natural tones. Avoid oversaturation. Prioritize believable MLS compliance.",
  standard: "Balanced enhancement suitable for most listing marketing.",
  dramatic:
    "More vibrant sky and warmer twilight glow while staying photorealistic.",
};

/**
 * Resolves the prompt sent to FLUX Kontext for a given edit type.
 */
export function resolveAiEditPrompt(
  editType: AiEditType,
  override?: string,
  preset: AiEditPreset = "standard",
): string {
  const trimmedOverride = override?.trim();
  if (trimmedOverride && trimmedOverride.length >= MIN_PROMPT_OVERRIDE_LENGTH) {
    return trimmedOverride;
  }
  return `${BASE_PROMPTS[editType]} ${PRESET_MODIFIERS[preset]}`;
}
