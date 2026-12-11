import { z } from "zod";

export const SERVICE_TYPES = [
  "basic_edit",
  "hdr_blend",
  "sky_replacement",
  "twilight_conversion",
  "virtual_staging",
  "video_walkthrough",
  "drone_edit",
] as const;

// Realistic ceiling — prevents accidental or malicious oversized Stripe charges.
export const MAX_QUANTITY_PER_ITEM = 500;
export const ORDERABLE_SERVICE_TYPES = SERVICE_TYPES.filter((type) => type !== "video_walkthrough");

const ALLOWED_FILE_HOSTS = [
  "drive.google.com",
  "www.dropbox.com",
  "dropbox.com",
];

export const OrderItemSchema = z.object({
  serviceType: z.enum(ORDERABLE_SERVICE_TYPES),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM),
});

export const CreateOrderSchema = z.object({
  clientEmail: z.string().email(),
  clientName: z.string().min(2).max(100),
  fileLink: z
    .string()
    .url()
    .refine(
      (url) => {
        try {
          const { protocol, hostname } = new URL(url);
          return (protocol === "https:" || protocol === "http:") && ALLOWED_FILE_HOSTS.includes(hostname);
        } catch {
          return false;
        }
      },
      { message: "File link must be a Google Drive or Dropbox URL." },
    ),
  specialNotes: z.string().max(500).optional(),
  items: z.array(OrderItemSchema).min(1),
  rushDelivery: z.boolean().default(false),
  eveningWindow: z.boolean().default(false),
  paymentMethod: z.enum(["paypal", "upi"]).default("paypal"),
});

export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;
