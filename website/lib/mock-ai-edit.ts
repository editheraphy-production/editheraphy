import type { AiEditType } from "@/types";
import type { AiEditPreset } from "@/lib/ai-edit";

export interface MockAiEditOutput {
  outputBuffer: Buffer;
  contentType: "image/svg+xml";
  extension: "svg";
}

const EDIT_LABELS: Record<AiEditType, string> = {
  sky_replacement: "Sky replacement",
  twilight_conversion: "Twilight conversion",
};

const PRESET_LABELS: Record<AiEditPreset, string> = {
  subtle: "Subtle",
  standard: "Standard",
  dramatic: "Dramatic",
};

const MAX_EMBEDDED_MOCK_IMAGE_BASE64_LENGTH = 350_000;

export function isMockAiEditEnabled(): boolean {
  if (process.env.AI_EDIT_MOCK_MODE !== "true") {
    return false;
  }

  const vercelEnv = process.env.VERCEL_ENV;
  if (vercelEnv) {
    return vercelEnv !== "production";
  }

  return process.env.NODE_ENV !== "production";
}

export function createMockAiEditOutput({
  editType,
  preset,
  inputImageBase64,
  mimeType,
}: {
  editType: AiEditType;
  preset: AiEditPreset;
  inputImageBase64?: string;
  mimeType?: string;
}): MockAiEditOutput {
  const isTwilight = editType === "twilight_conversion";
  const title = EDIT_LABELS[editType];
  const presetLabel = PRESET_LABELS[preset];
  const skyStart = isTwilight ? "#1E1B4B" : "#38BDF8";
  const skyEnd = isTwilight ? "#FB923C" : "#DBEAFE";
  const accent = isTwilight ? "#F97316" : "#2DD4BF";

  const uploadedImage =
    inputImageBase64 &&
    mimeType &&
    inputImageBase64.length <= MAX_EMBEDDED_MOCK_IMAGE_BASE64_LENGTH;
  const imageLayer = uploadedImage
    ? `<image href="data:${mimeType};base64,${inputImageBase64}" x="0" y="0" width="1200" height="800" preserveAspectRatio="xMidYMid slice" opacity="0.92"/>
  <rect width="1200" height="${isTwilight ? "800" : "430"}" fill="url(#sky)" opacity="${isTwilight ? "0.72" : "0.58"}"/>
  <rect y="520" width="1200" height="280" fill="${isTwilight ? "#111827" : "#10B981"}" opacity="${isTwilight ? "0.34" : "0.12"}"/>
  ${
    isTwilight
      ? '<circle cx="930" cy="170" r="120" fill="#FDBA74" opacity="0.48"/><rect x="0" y="0" width="1200" height="800" fill="#1E1B4B" opacity="0.28"/><rect x="220" y="455" width="96" height="60" rx="10" fill="#FDE68A" opacity="0.74"/><rect x="382" y="455" width="96" height="60" rx="10" fill="#FDE68A" opacity="0.74"/>'
      : '<circle cx="990" cy="140" r="92" fill="#FEF3C7" opacity="0.42"/><ellipse cx="210" cy="120" rx="82" ry="30" fill="#FFFFFF" opacity="0.48"/><ellipse cx="292" cy="108" rx="68" ry="26" fill="#FFFFFF" opacity="0.42"/>'
  }`
    : `<rect width="1200" height="800" fill="url(#sky)"/>
  <circle cx="980" cy="150" r="${isTwilight ? "44" : "70"}" fill="${isTwilight ? "#FBBF24" : "#FEF3C7"}" opacity="0.9"/>
  <rect y="560" width="1200" height="240" fill="url(#lawn)"/>
  <path d="M260 560V360l340-190 340 190v200Z" fill="#F8FAFC" stroke="#0F172A" stroke-width="10"/>
  <path d="M230 375 600 165l370 210" fill="none" stroke="#0F172A" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="382" y="418" width="132" height="92" rx="8" fill="${isTwilight ? "#FDE68A" : "#BFDBFE"}" stroke="#0F172A" stroke-width="8"/>
  <rect x="686" y="418" width="132" height="92" rx="8" fill="${isTwilight ? "#FDE68A" : "#BFDBFE"}" stroke="#0F172A" stroke-width="8"/>
  <rect x="548" y="442" width="104" height="118" rx="8" fill="#334155"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800" role="img" aria-label="${title} mock AI edit">
  <defs>
    <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="${skyStart}"/>
      <stop offset="100%" stop-color="${skyEnd}"/>
    </linearGradient>
    <linearGradient id="lawn" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="#14532D"/>
      <stop offset="100%" stop-color="#86EFAC"/>
    </linearGradient>
  </defs>
  ${imageLayer}
  <rect x="72" y="64" width="466" height="154" rx="28" fill="rgba(255,255,255,0.88)"/>
  <text x="108" y="126" font-family="Arial, Helvetica, sans-serif" font-size="38" font-weight="700" fill="#0F172A">${title}</text>
  <text x="108" y="176" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#334155">${presetLabel} test output - mock provider</text>
  <rect x="72" y="704" width="316" height="48" rx="24" fill="${accent}"/>
  <text x="108" y="736" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="700" fill="#0F172A">No paid AI call made</text>
</svg>`;

  return {
    outputBuffer: Buffer.from(svg, "utf8"),
    contentType: "image/svg+xml",
    extension: "svg",
  };
}
