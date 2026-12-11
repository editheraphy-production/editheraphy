import { z } from "zod";
import { isHttpUrl } from "@/lib/safe-url";

export const UpdateStatusSchema = z.object({
  status: z.enum([
    "paid",
    "in_progress",
    "quality_check",
    "delivered",
    "cancelled",
  ]),
});

export const DeliverOrderSchema = z.object({
  deliveryLink: z
    .string()
    .url()
    .refine(isHttpUrl, { message: "Delivery link must be an http(s) URL." }),
  deliveryNotes: z.string().max(500).optional(),
});

export type UpdateStatusInput = z.infer<typeof UpdateStatusSchema>;
export type DeliverOrderInput = z.infer<typeof DeliverOrderSchema>;
