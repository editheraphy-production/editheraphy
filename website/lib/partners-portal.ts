// Shared types + constants for the partner portal (editor login + dashboard) and
// its admin provisioning UI. DB rows mirror the edi_partner_* tables from
// infra/supabase/tbc-platform/09-editheraphy-partners.sql. No secrets here.

// app_metadata.role stamped on the Supabase Auth user at provision time. Drives
// UI routing/gating only — data isolation is enforced by RLS on auth.uid().
export const PARTNER_EDITOR_ROLE = "partner_editor" as const;
export const PARTNER_CLIENT_ROLE = "partner_client" as const;
export type PartnerAuthRole =
  | typeof PARTNER_EDITOR_ROLE
  | typeof PARTNER_CLIENT_ROLE;

export interface PartnerTeamRow {
  id: string;
  slug: string;
  display_name: string;
  logo_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  bio: string | null;
  specialties: string[];
  status: "active" | "paused";
  created_at: string;
}

export interface PartnerAccountRow {
  id: string;
  partner_team_id: string;
  auth_user_id: string | null;
  role: "editor";
  email: string;
  display_name: string | null;
  created_at: string;
}

export interface PartnerClientRow {
  id: string;
  partner_team_id: string;
  client_type: "photographer";
  business_name: string;
  contact_email: string | null;
  auth_user_id: string | null;
  default_style_preset: string | null;
  notes: string | null;
  created_at: string;
}

export interface ClientAiAllowanceRow {
  id: string;
  partner_team_id: string;
  partner_client_id: string;
  free_images_used: number;
  free_image_cap: number;
  cycle_started_at: string;
}

export interface CreditLedgerRow {
  id: string;
  partner_team_id: string;
  partner_client_id: string | null;
  delta_cents: number;
  reason:
    | "referral_grant"
    | "client_free_tier"
    | "ai_usage_debit"
    | "admin_adjustment";
  balance_after_cents: number;
  notes: string | null;
  created_at: string;
}

export type InvoiceRequestStatus =
  | "requested"
  | "in_progress"
  | "sent"
  | "paid";

export interface InvoiceRequestRow {
  id: string;
  partner_team_id: string;
  requested_by: string | null;
  services_summary: string;
  amount_estimate_cents: number | null;
  status: InvoiceRequestStatus;
  notes: string | null;
  created_at: string;
}

// Must match the edi_partner_ai_edit_type enum in the migration.
export const AI_EDIT_TYPES = [
  { value: "object_removal_interior", label: "Object removal — interior" },
  { value: "object_removal_exterior", label: "Object removal — exterior" },
  { value: "virtual_staging", label: "Virtual staging" },
  { value: "twilight_conversion", label: "Twilight conversion" },
  { value: "sky_replacement", label: "Sky replacement" },
  { value: "custom", label: "Custom / other" },
] as const;

export type AiEditType = (typeof AI_EDIT_TYPES)[number]["value"];

export type PartnerAiRequestStatus =
  | "awaiting_ai_implementation"
  | "analyzing"
  | "ready_for_review"
  | "completed"
  | "cancelled";

// One AI review suggestion. The shape is tolerant on purpose: ai_suggestions is
// jsonb written by a review job that does not exist yet, so the UI accepts either
// a bare string or an object and renders whichever it gets.
export type AiReviewSuggestion =
  | string
  | { label?: string; text?: string; note?: string; severity?: string };

export type AiReviewEditorResponse =
  | "accepted"
  | "fixed_resubmitted"
  | "ai_autofix_requested";

export type AiReviewStatus =
  | "awaiting_ai_implementation"
  | "open"
  | "in_review"
  | "complete";

export interface AiReviewCycleRow {
  id: string;
  order_id: string | null;
  partner_team_id: string;
  ai_request_id: string | null;
  round_number: number;
  ai_suggestions: AiReviewSuggestion[];
  editor_response: AiReviewEditorResponse | null;
  status: AiReviewStatus;
  created_at: string;
}

// Renders any accepted suggestion shape as a single line of text.
export function suggestionText(s: AiReviewSuggestion): string {
  if (typeof s === "string") return s;
  return s.label ?? s.text ?? s.note ?? JSON.stringify(s);
}

export interface PartnerAiRequestRow {
  id: string;
  partner_team_id: string;
  partner_client_id: string | null;
  drive_link: string | null;
  requested_edit_types: AiEditType[];
  custom_instructions: string | null;
  status: PartnerAiRequestStatus;
  submitted_by: string | null;
  created_at: string;
}
