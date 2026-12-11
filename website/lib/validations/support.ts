import { z } from "zod";

const sessionId = z.string().uuid();

export const SupportChatMessageSchema = z.object({
  session_id: sessionId,
  message: z.string().trim().min(1).max(1500),
});

export const SupportHandoffSchema = z.object({
  session_id: sessionId,
  name: z.string().trim().max(100).optional(),
  email: z.string().trim().email().max(254).optional(),
  phone: z.string().trim().regex(/^[+\d ().-]{7,30}$/).optional(),
  conversation_summary: z.string().max(2000).optional(),
  source_path: z.string().max(500).optional(),
}).refine((data) => data.email || data.phone, {
  message: "Enter an email address or phone number.",
});
