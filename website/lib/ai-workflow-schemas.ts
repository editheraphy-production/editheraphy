import { z } from "zod";

export const FailureTagSchema = z.enum([
  "geometry_drift",
  "incomplete_removal",
  "texture_artifact",
  "shadow_mismatch",
  "unintended_removal",
  "color_shift",
]);

export const DeliveryFormatSchema = z.object({
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  colorSpace: z.enum(["sRGB"]).default("sRGB"),
  quality: z.number().int().min(1).max(100).default(92),
  preserveDimensions: z.literal(true).default(true),
});

export const CreateExteriorRemovalWorkflowSchema = z.object({
  partnerClientId: z.string().uuid(),
  source: z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("upload"),
      location: z.string().max(500).optional(),
    }),
    z.object({
      kind: z.literal("google_drive"),
      location: z.string().url(),
      selectedFileIds: z
        .array(z.string().trim().min(1).max(300))
        .min(1)
        .max(100),
    }),
  ]),
  removalInstructions: z.string().trim().min(10).max(4000),
  clientStyleProfile: z.object({
    preset: z.string().trim().max(160).optional(),
    notes: z.string().trim().max(1000).optional(),
  }),
  deliveryFormat: DeliveryFormatSchema,
  provider: z.enum(["bfl", "nvidia", "openai_compatible"]).default("bfl"),
  generationParameters: z
    .object({
      seed: z.number().int().nonnegative().optional(),
      guidance: z.number().min(0).max(20).optional(),
    })
    .default({}),
});

export const ImportDriveFilesSchema = z.object({
  workflowRunId: z.string().uuid(),
  fileIds: z.array(z.string().trim().min(1).max(300)).min(1).max(100),
});

export const ExecuteWorkflowSchema = z.object({
  workflowRunId: z.string().uuid(),
});

export const ReviewWorkflowJobSchema = z
  .object({
    verdict: z.enum(["approved", "retry_requested", "manual_edit_required"]),
    failureTags: z.array(FailureTagSchema).max(6).default([]),
    notes: z.string().trim().max(2000).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.verdict !== "approved" && value.failureTags.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["failureTags"],
        message: "Select at least one failure tag",
      });
    }
  });

export const WorkflowJobIdSchema = z.object({ id: z.string().uuid() });
