// Server-only — never import in client components.
// NVIDIA vision-language "decide what edit to make" agent — the reasoning
// step that runs before lib/nvidia-image.ts's pixel-editing call when an
// admin submits a job with provider "nvidia" and auto === true. Lazy config
// check mirrors lib/bfl.ts and lib/nvidia-image.ts: never read
// process.env.NVIDIA_API_KEY at module load.
//
// Message shape (system + user text + image_url content block) is the
// proven vision-language call shape from
// packages/mcp-nvidia-build/src/index.ts's nvidia_vision_describe tool,
// adapted here for a structured JSON decision instead of free-text.

import { z } from "zod";
import { nvidiaFetchWithRetry } from "@/lib/_nvidia-fetch";
import { resolveAiEditPrompt } from "@/lib/ai-edit";
import type { AiEditType } from "@/types";

function getNvidiaBaseUrl(): string {
  return process.env.NVIDIA_BASE_URL ?? "https://integrate.api.nvidia.com/v1";
}

function getNvidiaAgentModel(): string {
  return (
    process.env.NVIDIA_AGENT_MODEL ?? "nvidia/llama-3.1-nemotron-nano-vl-8b-v1"
  );
}

function getNvidiaApiKey(): string {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) {
    // Defense in depth — callers must check isNvidiaConfigured() first
    // (lib/nvidia-image.ts) and return a 503 before ever reaching here.
    throw new Error("NVIDIA_API_KEY is not configured");
  }
  return key;
}

export interface RunNvidiaEditAgentArgs {
  imageBase64: string;
  // needed to build a correct data: URL
  mimeType: string;
  // the order's ordered service_type values, for context only
  serviceTypes: string[];
  allowedEditTypes: readonly AiEditType[];
}

export interface RunNvidiaEditAgentResult {
  editType: AiEditType;
  prompt: string;
  usedFallback: boolean;
}

const SYSTEM_PROMPT =
  "You are a real-estate listing photo editing assistant working for a managed photo-editing " +
  "service. You will be shown a single listing photo and the service type(s) the client ordered " +
  "for it. Decide which single edit type best matches what the photo needs and the order context, " +
  "then write a detailed, photorealistic, MLS-listing-appropriate edit instruction for it — " +
  "matching lighting, color temperature, and shadow direction to the existing scene, keeping all " +
  "architectural elements, foliage, and composition otherwise unchanged. " +
  'Respond with ONLY a JSON object of the exact shape {"editType": "...", "prompt": "..."} ' +
  "— no markdown, no code fences, no commentary before or after the JSON.";

/**
 * Builds the local Zod schema for the agent's JSON response, with editType
 * constrained to the runtime allowedEditTypes array.
 */
function buildAgentResponseSchema(allowedEditTypes: readonly AiEditType[]) {
  const [first, ...rest] = allowedEditTypes;
  return z.object({
    editType: z.enum([first, ...rest] as [AiEditType, ...AiEditType[]]),
    prompt: z.string().min(10),
  });
}

/**
 * Calls an NVIDIA vision-language model to decide the edit type and prompt
 * for a listing photo, given the ordered service type(s) for context. Never
 * throws on a malformed/unparseable agent response — falls back to the
 * first allowed edit type's default prompt and reports usedFallback: true
 * so the caller can still record triggered_by: "nvidia_agent" while flagging
 * the fallback. Network/auth failures from the NVIDIA call itself DO throw
 * (handled by the route's existing failure path), since those should mark
 * the whole job "failed" rather than silently substitute a default.
 */
export async function runNvidiaEditAgent(
  args: RunNvidiaEditAgentArgs,
): Promise<RunNvidiaEditAgentResult> {
  const apiKey = getNvidiaApiKey();
  const baseUrl = getNvidiaBaseUrl();
  const model = getNvidiaAgentModel();

  const serviceTypesLine =
    args.serviceTypes.length > 0
      ? `Ordered service type(s) for this photo: ${args.serviceTypes.join(", ")}.`
      : "No specific service type was recorded for this photo — use your best judgment from the image alone.";

  const response = await nvidiaFetchWithRetry(
    `${baseUrl}/chat/completions`,
    apiKey,
    {
      method: "POST",
      body: {
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              {
                type: "text",
                text:
                  `${serviceTypesLine} Allowed editType values: ${args.allowedEditTypes.join(", ")}. ` +
                  "Look at the attached photo and respond with the JSON object described in the system prompt.",
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${args.mimeType};base64,${args.imageBase64}`,
                },
              },
            ],
          },
        ],
      },
    },
  );

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `NVIDIA edit agent failed (${response.status}): ${errorText.slice(0, 500)}`,
    );
  }

  const fallback = (): RunNvidiaEditAgentResult => {
    const fallbackEditType = args.allowedEditTypes[0];
    return {
      editType: fallbackEditType,
      prompt: resolveAiEditPrompt(fallbackEditType),
      usedFallback: true,
    };
  };

  let rawBody: unknown;
  try {
    rawBody = await response.json();
  } catch {
    // Network/transport succeeded but body wasn't JSON — treat as a
    // malformed agent response, not a hard failure of the pipeline.
    return fallback();
  }

  const messageText = extractMessageText(rawBody);
  if (!messageText) {
    return fallback();
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(stripCodeFences(messageText));
  } catch {
    return fallback();
  }

  const schema = buildAgentResponseSchema(args.allowedEditTypes);
  const result = schema.safeParse(parsedJson);
  if (!result.success) {
    return fallback();
  }

  return {
    editType: result.data.editType,
    prompt: result.data.prompt,
    usedFallback: false,
  };
}

/**
 * Pulls the assistant message text out of an OpenAI-compatible
 * chat/completions response body. Defensive — returns null rather than
 * throwing if the shape doesn't match, so the caller can fall back.
 */
function extractMessageText(body: unknown): string | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const choices = (body as Record<string, unknown>).choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    return null;
  }
  const first = choices[0] as Record<string, unknown> | undefined;
  const message = first?.message as Record<string, unknown> | undefined;
  const content = message?.content;
  return typeof content === "string" ? content : null;
}

/**
 * Models occasionally wrap JSON in ```json ... ``` fences despite
 * instructions not to — strip them defensively before JSON.parse.
 */
function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenceMatch ? fenceMatch[1] : trimmed;
}
