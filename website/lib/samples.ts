import { z } from "zod";
import { isHttpUrl } from "@/lib/safe-url";

// Sample-matching + messaging domain. Shared by the public request form, the
// admin console, the partner dashboard and the photographer review page.
//
// Privacy rule (owner, 2026-09-26): editing teams NEVER see photographer
// identity. Anything a team receives is built from TEAM_SAFE_SAMPLE_COLUMNS
// and carries the client_code, never a name/email/phone/business.

export const SAMPLE_SERVICES = [
  "hdr_blend",
  "sky_replacement",
  "twilight_conversion",
  "object_removal",
  "virtual_staging",
  "interior_brightening",
  "lawn_repair",
] as const;
export type SampleService = (typeof SAMPLE_SERVICES)[number];

export const SAMPLE_SERVICE_LABELS: Record<SampleService, string> = {
  hdr_blend: "HDR blending",
  sky_replacement: "Sky replacement",
  twilight_conversion: "Virtual twilight",
  object_removal: "Object & clutter removal",
  virtual_staging: "Virtual staging",
  interior_brightening: "Interior brightening",
  lawn_repair: "Grass & lawn repair",
};

export const WEEKLY_VOLUMES = ["lt50", "50to150", "150to300", "gt300"] as const;
export const WEEKLY_VOLUME_LABELS: Record<
  (typeof WEEKLY_VOLUMES)[number],
  string
> = {
  lt50: "Under 50 images/week",
  "50to150": "50–150 images/week",
  "150to300": "150–300 images/week",
  gt300: "300+ images/week",
};

export type SampleStatus =
  | "requested"
  | "assigned"
  | "team_delivered"
  | "sent_to_client"
  | "approved"
  | "changes_requested"
  | "declined"
  | "cancelled";

export const SAMPLE_STATUS_LABELS: Record<SampleStatus, string> = {
  requested: "New request",
  assigned: "With editing team",
  team_delivered: "Awaiting Editheraphy QC",
  sent_to_client: "Sent to photographer",
  approved: "Approved — matched",
  changes_requested: "Revision requested",
  declined: "Declined",
  cancelled: "Cancelled",
};

// Photographer-facing wording — hides internal steps like QC.
export const SAMPLE_CLIENT_STATUS: Record<SampleStatus, string> = {
  requested: "Received — we're choosing the right studio",
  assigned: "Your sample is being edited",
  team_delivered: "Edited — in Editheraphy quality check",
  sent_to_client: "Ready for your review",
  approved: "Approved — you're matched with your studio",
  changes_requested: "Revision in progress",
  declined: "Closed",
  cancelled: "Cancelled",
};

// The ONLY columns a partner team may ever receive. Keep identity columns
// (photographer_name, photographer_email, business_name, phone, auth_user_id,
// public_token, attribution, client_ip_hash, admin_notes, delivered_link)
// out of this list.
export const TEAM_SAFE_SAMPLE_COLUMNS =
  "id, created_at, status, client_code, file_link, services, style_notes, team_delivery_link, team_notes, client_feedback, assigned_at, team_delivered_at" as const;

export interface TeamSafeSample {
  id: string;
  created_at: string;
  status: SampleStatus;
  client_code: string;
  file_link: string;
  services: string[];
  style_notes: string | null;
  team_delivery_link: string | null;
  team_notes: string | null;
  client_feedback: string | null;
  assigned_at: string | null;
  team_delivered_at: string | null;
}

export interface SampleRequestRow extends TeamSafeSample {
  updated_at: string;
  public_token: string;
  photographer_name: string;
  photographer_email: string;
  business_name: string | null;
  phone: string | null;
  weekly_volume: (typeof WEEKLY_VOLUMES)[number] | null;
  auth_user_id: string | null;
  requested_team_id: string | null;
  assigned_team_id: string | null;
  partner_client_id: string | null;
  delivered_link: string | null;
  admin_notes: string | null;
  sent_to_client_at: string | null;
  decided_at: string | null;
  attribution: Record<string, string>;
  source_path: string | null;
}

const httpsUrl = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (v) => isHttpUrl(v) && v.startsWith("https://"),
    "Use a secure https:// share link (Google Drive, Dropbox, WeTransfer…)",
  );

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const SampleRequestSchema = z.object({
  name: z.string().trim().min(1, "Your name is required").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(254),
  businessName: optionalText(160),
  phone: z
    .string()
    .trim()
    .max(32)
    .regex(
      /^[+()\d\s.-]*$/,
      "Phone can only contain digits, spaces and + ( ) -",
    )
    .optional()
    .transform((v) => (v ? v : undefined)),
  weeklyVolume: z.enum(WEEKLY_VOLUMES),
  fileLink: httpsUrl,
  services: z
    .array(z.enum(SAMPLE_SERVICES))
    .min(1, "Pick at least one edit type")
    .max(SAMPLE_SERVICES.length),
  styleNotes: optionalText(2000),
  // Active team slug, or "match" to let Editheraphy pick.
  team: z.string().trim().min(1).max(80).default("match"),
  attribution: z
    .record(z.string().max(40), z.string().max(200))
    .optional()
    .default({}),
  sourcePath: z.string().max(300).optional(),
  // Honeypot — real users never see or fill this.
  website: z.string().max(500).optional(),
});
export type SampleRequestInput = z.input<typeof SampleRequestSchema>;

export const AdminSampleActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("quick_assign") }),
  z.object({ action: z.literal("assign"), teamId: z.string().uuid() }),
  z.object({
    action: z.literal("send_to_client"),
    deliveredLink: httpsUrl,
    note: optionalText(2000),
  }),
  z.object({ action: z.literal("decline"), note: optionalText(2000) }),
  z.object({ action: z.literal("note"), note: z.string().trim().max(4000) }),
]);

export const TeamSampleDeliverySchema = z.object({
  deliveryLink: httpsUrl,
  notes: optionalText(2000),
});

export const SampleDecisionSchema = z.object({
  decision: z.enum(["approve", "request_changes"]),
  feedback: optionalText(2000),
});

export const MessageSchema = z.object({
  body: z.string().trim().min(1, "Message is empty").max(4000),
  // Required for team/admin callers (which client thread); ignored for clients.
  clientId: z.string().uuid().optional(),
  // Admin only — which team's thread.
  teamId: z.string().uuid().optional(),
});

// Strips contact details so neither side can take the relationship off-platform
// by accident. URLs are set aside first so long Drive/Dropbox ids are not
// mistaken for phone numbers; chat-app deep links (wa.me, t.me) are hidden.
const CONTACT_LINK =
  /^https?:\/\/(www\.)?(wa\.me|api\.whatsapp\.com|t\.me|telegram\.me)\//i;
const HIDDEN_CONTACT = "[off-platform contact hidden]";

export function redactContactDetails(input: string): {
  text: string;
  redacted: boolean;
} {
  const urls: string[] = [];
  let redacted = false;
  let text = input.replace(/https?:\/\/[^\s<>"]+/gi, (m) => {
    if (CONTACT_LINK.test(m)) {
      redacted = true;
      return HIDDEN_CONTACT;
    }
    urls.push(m);
    return `\u0000${urls.length - 1}\u0000`;
  });

  const scrubbed = text
    .replace(/mailto:\S+/gi, "[email hidden]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email hidden]")
    .replace(/(?:\+?\d[\s().-]{0,2}){9,}\d/g, "[phone hidden]");
  if (scrubbed !== text) redacted = true;
  text = scrubbed;

  text = text.replace(
    /\u0000(\d+)\u0000/g,
    (_m, i: string) => urls[Number(i)] ?? "",
  );
  return { text, redacted };
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
