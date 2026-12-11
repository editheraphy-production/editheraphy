import { z } from "zod";
import { CreateOrderSchema } from "@/lib/validations/order";

export const WORKSET_PHOTO_LIMIT = 25;
export const WORKSET_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const WORKSET_IMAGE_LIMIT_BYTES = 25 * 1024 * 1024;
export const WORKSET_IMAGE_BUCKET = "edi-workset-originals";
export const WORKSET_PREVIEW_BUCKET = "edi-workset-previews";

export const WorksetInput = CreateOrderSchema.pick({
  fileLink: true,
  specialNotes: true,
  items: true,
}).extend({ title: z.string().trim().min(2).max(100) })
  .superRefine(({ items }, context) => {
    if (items.length > 6 || new Set(items.map((item) => item.serviceType)).size !== items.length) {
      context.addIssue({ code: "custom", path: ["items"], message: "Select each photo service once." });
    }
    if (items.some(({ serviceType }) => serviceType === "video_walkthrough")) {
      context.addIssue({ code: "custom", path: ["items"], message: "Preview-first checkout is available for photos only." });
    }
  });

const note = z.string().trim().min(1).max(1000);
const uuid = z.string().uuid();

export const WorksetAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("assign"), teamId: uuid, dueAt: z.iso.datetime().optional() }),
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("message"), text: note }),
  z.object({ action: z.literal("upload"), mediaType: z.enum(WORKSET_IMAGE_TYPES) }),
  z.object({ action: z.literal("prepare"), fileId: uuid, revision: z.number().int().nonnegative(), mediaType: z.enum(WORKSET_IMAGE_TYPES) }),
  z.object({ action: z.literal("submit") }),
  z.object({ action: z.literal("publish") }),
  z.object({ action: z.literal("return_qc"), text: note }),
  z.object({ action: z.literal("revise"), text: note }),
  z.object({ action: z.literal("checkout") }),
  z.object({ action: z.literal("cancel") }),
]);

export const WorksetBillingAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("enable_invoice"), ownerId: uuid, termsDays: z.number().int().min(1).max(90) }),
  z.object({ action: z.literal("issue_invoice"), ownerId: uuid, ids: z.array(uuid).min(1).max(100) }),
  z.object({ action: z.literal("settle_invoice"), invoiceId: uuid }),
]);

export type WorksetStatus = "received" | "editing" | "quality_check" | "preview_ready" | "cancelled";
export type WorksetPaymentStatus = "unpaid" | "paid" | "invoiced";
export type WorksetActor = "photographer" | "editor" | "admin";
export type WorksetActivity = { actor: WorksetActor | "system"; event: string; text?: string; at: string };
export type WorksetItem = z.infer<typeof WorksetInput>["items"][number] & { unitPriceCents: number };
