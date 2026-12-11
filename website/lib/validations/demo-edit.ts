import { z } from "zod";
import { AI_EDIT_TYPES } from "@/lib/validations/ai-edit";
import { AI_EDIT_PRESETS } from "@/lib/ai-edit";

export const DemoEditCreateSchema = z.object({
  editType: z.enum(AI_EDIT_TYPES),
  preset: z.enum(AI_EDIT_PRESETS).default("standard"),
});

export type DemoEditCreateInput = z.infer<typeof DemoEditCreateSchema>;

// GET /api/demo-edit/:id only takes the :id path param — validated where
// it's extracted from params, mirroring AiEditJobIdSchema's convention.
export const DemoEditJobIdSchema = z.string().uuid();
