export type ServiceType =
  | "basic_edit"
  | "hdr_blend"
  | "sky_replacement"
  | "twilight_conversion"
  | "virtual_staging"
  | "video_walkthrough"
  | "drone_edit";

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "in_progress"
  | "quality_check"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  id: string;
  order_id: string;
  service_type: ServiceType;
  quantity: number;
  unit_price_cents: number;
  subtotal_cents: number;
}

export interface Order {
  id: string;
  created_at: string;
  updated_at: string;
  client_id: string | null;
  client_email: string;
  client_name: string;
  status: OrderStatus;
  file_link: string;
  special_notes: string | null;
  rush_delivery: boolean;
  subtotal_cents: number;
  rush_surcharge_cents: number;
  amount_cents: number;
  currency: string;
  stripe_session_id: string | null;
  stripe_payment_intent: string | null;
  paypal_order_id: string | null;
  paypal_capture_id: string | null;
  evening_window: boolean;
  delivery_assets: string[] | null;
  delivery_link: string | null;
  delivery_notes: string | null;
  paid_at: string | null;
  delivered_at: string | null;
  order_items?: OrderItem[];
}

export interface PortfolioItem {
  id: string;
  category: ServiceType;
  before_image_url: string;
  after_image_url: string;
  caption: string | null;
  sort_order: number;
  is_published: boolean;
}

export type ListingStatus = "draft" | "published" | "sold" | "archived";

export interface PropertyListing {
  id: string;
  slug: string;
  title: string;
  address_line: string | null;
  city: string;
  state: string | null;
  country: string;
  price_display: string | null;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  description: string | null;
  hero_image_url: string | null;
  contact_email: string;
  contact_phone: string | null;
  status: ListingStatus;
  published_at: string | null;
  property_listing_media?: PropertyListingMedia[];
}

export interface PropertyListingMedia {
  id: string;
  listing_id: string;
  media_type: string;
  url: string;
  caption: string | null;
  sort_order: number;
  is_before_after_pair: boolean;
}

export type AiEditType = "sky_replacement" | "twilight_conversion";

export type AiEditJobStatus =
  | "pending"
  | "processing"
  | "ready"
  | "accepted"
  | "discarded"
  | "failed";

// "bfl" — Black Forest Labs FLUX Kontext (original, default provider).
// "nvidia" — NVIDIA's hosted API (build.nvidia.com / integrate.api.nvidia.com).
// "openai_compatible" — any backend matching OpenAI's /images/edits REST
// shape, configured via OPENAI_COMPATIBLE_* env vars.
export type AiEditProvider = "bfl" | "nvidia" | "openai_compatible";

// "admin_manual" — admin picked the edit type and prompt by hand.
// "nvidia_agent" — an NVIDIA vision-language model picked editType/prompt.
export type AiEditTriggeredBy = "admin_manual" | "nvidia_agent";

export interface AiEditJob {
  id: string;
  created_at: string;
  updated_at: string;
  order_id: string | null;
  edit_type: AiEditType;
  status: AiEditJobStatus;
  prompt: string;
  input_storage_path: string | null;
  output_storage_path: string | null;
  bfl_request_id: string | null;
  cost_cents: number | null;
  error: string | null;
  provider: AiEditProvider;
  triggered_by: AiEditTriggeredBy;
  nvidia_request_id: string | null;
}

// Public, anonymous "try the AI editor" homepage demo. Fully separate from
// AiEditJob/ai_edit_jobs — no order_id, no provider/triggered_by (BFL only,
// always admin-equivalent resolution), but tracks client_ip_hash for rate
// limiting since there is no auth to key off of.
export interface DemoEditJob {
  id: string;
  created_at: string;
  updated_at: string;
  edit_type: AiEditType;
  status: AiEditJobStatus;
  prompt: string;
  input_storage_path: string | null;
  output_storage_path: string | null;
  bfl_request_id: string | null;
  client_ip_hash: string;
  cost_cents: number | null;
  error: string | null;
}
