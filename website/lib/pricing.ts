import type { ServiceType } from "@/types";

export const SERVICE_PRICES_CENTS: Record<ServiceType, number> = {
  basic_edit: 70,
  hdr_blend: 90,
  sky_replacement: 90,
  twilight_conversion: 500,
  virtual_staging: 2500,
  video_walkthrough: 5000,
  drone_edit: 300,
};

export const VIDEO_WALKTHROUGH_LAUNCH_COPY =
  "We are currently training our dedicated video editing pods to meet our strict quality benchmarks. We will only launch this service once our team can guarantee top-tier cinematic quality.";

export const RUSH_MULTIPLIER = 1.5;

export const SERVICE_LABELS: Record<ServiceType, string> = {
  basic_edit: "Basic Edit",
  hdr_blend: "HDR Blend",
  sky_replacement: "Sky Replacement",
  twilight_conversion: "Twilight Conversion",
  virtual_staging: "Virtual Staging",
  video_walkthrough: "Video Walkthrough",
  drone_edit: "Drone / Aerial Edit",
};

export const SERVICE_UNITS: Record<ServiceType, string> = {
  basic_edit: "per image",
  hdr_blend: "per image",
  sky_replacement: "per image",
  twilight_conversion: "per image",
  virtual_staging: "per room",
  video_walkthrough: "per video",
  drone_edit: "per image",
};

export const SERVICE_DESCRIPTIONS: Record<ServiceType, string> = {
  basic_edit:
    "Exposure correction, white balance, color grading, horizon straightening, lens distortion fix.",
  hdr_blend:
    "3-bracket RAW merge, tone mapping, window pull, full retouch. MLS-ready output.",
  sky_replacement:
    "Replace overcast or blown-out skies with vibrant blue or dramatic sunset sky.",
  twilight_conversion:
    "Transform a daytime exterior into a stunning dusk/twilight shot — no reshooting needed.",
  virtual_staging:
    "Add realistic furniture and décor to empty rooms. Increases buyer interest significantly.",
  video_walkthrough:
    "Color grade, stabilise, add transitions, music, and lower-thirds for listing videos.",
  drone_edit:
    "Color correct and enhance aerial exterior shots. Horizon fix and perspective correction included.",
};

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function calculateOrderTotal(
  items: { serviceType: ServiceType; quantity: number }[],
  rushDelivery: boolean,
): { subtotalCents: number; rushSurchargeCents: number; totalCents: number } {
  const subtotalCents = items.reduce(
    (sum, item) => sum + SERVICE_PRICES_CENTS[item.serviceType] * item.quantity,
    0,
  );
  const rushSurchargeCents = rushDelivery
    ? Math.round(subtotalCents * (RUSH_MULTIPLIER - 1))
    : 0;
  return {
    subtotalCents,
    rushSurchargeCents,
    totalCents: subtotalCents + rushSurchargeCents,
  };
}
