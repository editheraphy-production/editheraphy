import { z } from "zod";
import { isHttpUrl } from "@/lib/safe-url";

export const PartnerApplySchema = z.object({
  teamName: z.string().trim().min(2).max(100),
  contactName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().max(30).optional(),
  // .url() alone is not enough: zod accepts javascript:/data:/vbscript:, and
  // this value is rendered as a clickable link in the admin review queue.
  portfolioLink: z
    .string()
    .trim()
    .max(2048)
    .url()
    .refine(isHttpUrl, { message: "Portfolio link must be an http(s) URL." }),
  teamSize: z.enum(["solo", "2to5", "6to15", "gt15"]),
  experienceYears: z.enum(["lt1", "1to3", "3to5", "gt5"]),
  message: z.string().trim().max(1500).optional(),
});

export type PartnerApplyInput = z.infer<typeof PartnerApplySchema>;

export const TEAM_SIZE_LABELS: Record<PartnerApplyInput["teamSize"], string> = {
  solo: "Solo editor",
  "2to5": "2–5 editors",
  "6to15": "6–15 editors",
  gt15: "15+ editors",
};

export const EXPERIENCE_LABELS: Record<
  PartnerApplyInput["experienceYears"],
  string
> = {
  lt1: "Under 1 year",
  "1to3": "1–3 years",
  "3to5": "3–5 years",
  gt5: "5+ years",
};
