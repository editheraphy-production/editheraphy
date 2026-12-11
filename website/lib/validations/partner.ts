import { z } from "zod";
import { isHttpUrl } from "@/lib/safe-url";

const name = z.string().trim().min(2, "Enter at least 2 characters.").max(100);
export const PartnerApplySchema = z.object({
  teamName: name,
  contactName: name,
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  phone: z.string().trim().max(30)
    .transform((value) => value.replace(/[ ().-]/g, ""))
    .refine((value) => /^\+[1-9]\d{7,14}$/.test(value), "Enter a phone or WhatsApp number with country code, such as +91."),
  portfolioLink: z.string().trim().max(2048)
    .refine((value) => /^https?:\/\//i.test(value) && isHttpUrl(value), "Enter a portfolio URL starting with http:// or https://."),
  teamSize: z.enum(["solo", "2to5", "6to15", "gt15"], "Choose a team size."),
  experienceYears: z.enum(["lt1", "1to3", "3to5", "gt5"], "Choose your experience."),
  message: z.string().trim().min(20, "Describe your specialties and availability in at least 20 characters.").max(1500),
});

export type PartnerApplyInput = z.infer<typeof PartnerApplySchema>;

export const TEAM_SIZE_LABELS: Record<PartnerApplyInput["teamSize"], string> = {
  solo: "Solo editor", "2to5": "2–5 editors", "6to15": "6–15 editors", gt15: "15+ editors",
};
export const EXPERIENCE_LABELS: Record<PartnerApplyInput["experienceYears"], string> = {
  lt1: "Under 1 year", "1to3": "1–3 years", "3to5": "3–5 years", gt5: "5+ years",
};
