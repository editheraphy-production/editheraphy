import { z } from "zod";
import { AI_EDIT_TYPES } from "@/lib/partners-portal";

const editTypeValues = AI_EDIT_TYPES.map((t) => t.value) as [
  string,
  ...string[],
];

const GoogleDriveUrlSchema = z
  .string()
  .trim()
  .url("Paste a valid Google Drive link")
  .refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "drive.google.com" &&
      (/^\/drive\/(?:u\/\d+\/)?folders\/[A-Za-z0-9_-]+/.test(url.pathname) ||
        /^\/file\/d\/[A-Za-z0-9_-]+/.test(url.pathname))
    );
  }, "Only a Google Drive folder or file link is allowed");

// Client-side validation for partner-dashboard inserts. The DB (constraints +
// RLS) is the real guard; these give fast, friendly errors before the round-trip.

export const AddClientSchema = z.object({
  business_name: z.string().trim().min(1, "Business name is required").max(160),
  contact_email: z
    .string()
    .trim()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  default_style_preset: z.string().trim().max(160).optional().or(z.literal("")),
});
export type AddClientInput = z.infer<typeof AddClientSchema>;

export const InvoiceRequestSchema = z.object({
  services_summary: z
    .string()
    .trim()
    .min(1, "Describe the services to bill")
    .max(2000),
  amount_estimate_dollars: z
    .number({ message: "Enter a number" })
    .min(0)
    .max(1_000_000)
    .optional(),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});
export type InvoiceRequestInput = z.infer<typeof InvoiceRequestSchema>;

// Photographer client portal. Deliberately lighter than AiRequestSchema: the
// photographer describes what they need in plain language and doesn't pick AI
// edit types — Editheraphy/the editing team decide which tools apply.
export const ClientSubmissionSchema = z.object({
  drive_link: GoogleDriveUrlSchema,
  style_preset: z.string().trim().max(200).optional().or(z.literal("")),
  instructions: z.string().trim().max(2000).optional().or(z.literal("")),
});
export type ClientSubmissionInput = z.infer<typeof ClientSubmissionSchema>;

export const AiRequestSchema = z.object({
  partner_client_id: z.string().uuid("Select a client"),
  drive_link: z
    .union([GoogleDriveUrlSchema, z.literal("")])
    .optional()
    .default(""),
  requested_edit_types: z
    .array(z.enum(editTypeValues))
    .min(1, "Pick at least one edit type"),
  custom_instructions: z.string().trim().max(2000).optional().or(z.literal("")),
});
export type AiRequestInput = z.infer<typeof AiRequestSchema>;
