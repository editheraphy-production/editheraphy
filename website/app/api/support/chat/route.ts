import { NextResponse } from "next/server";
import { SupportChatMessageSchema } from "@tbc/support-chat";
import {
  buildSystemPrompt,
  classifyHandoff,
  completeChat,
  isAnyLlmConfigured,
  stripHandoffMarker,
} from "@tbc/support-chat/server";
import { EDITHERAPHY_SUPPORT_FAQ } from "@/lib/support-chat-faq";
import { isOverSupportChatRateLimit } from "@/lib/support-rate-limit";

const FALLBACK_REPLY =
  "AI chat is not fully configured yet. Please use **Talk to a human** below or the contact form on our homepage — our studio team will follow up.";

export async function POST(request: Request) {
  const parsed = SupportChatMessageSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 422 },
    );
  }

  const { message, session_id } = parsed.data;

  if (isOverSupportChatRateLimit(request)) {
    return NextResponse.json({
      reply:
        "You've sent many messages in a short time. Please use **Talk to a human** below so our team can help directly.",
      session_id,
      needs_handoff: true,
    });
  }

  if (!isAnyLlmConfigured()) {
    return NextResponse.json({
      reply: FALLBACK_REPLY,
      session_id,
      needs_handoff: true,
    });
  }

  const systemPrompt = buildSystemPrompt({
    appName: "Editheraphy Productions",
    appPurpose:
      "Editheraphy is a managed real estate photo and video editing studio for US photographers — 24-hour turnaround from an India-based editor team.",
    personaName: "Edit",
    personaRole: `You advise on how real estate listing images should be edited (HDR, skies, twilight, staging, consistency). Explain how outsourcing to Editheraphy saves photographers and brokerages time and money versus DIY editing. Emphasize trust for continuous, repeat shoots: consistent style, predictable delivery, and volume workflows. Do not give legal/MLS compliance advice beyond delivery-format basics.`,
    faqMarkdown: EDITHERAPHY_SUPPORT_FAQ,
    handoffHint:
      "Collect phone or email for a studio callback on volume pricing or custom style guides. Do not quote custom pricing without human review.",
    offTopicExamples: [
      "US flight booking (direct to pickmyflights.com)",
      "Karnataka tour planning (direct to gokarnago-explore.in)",
      "General web development (direct to thebraincord.com)",
      "Legal or MLS compliance advice beyond delivery format basics",
    ],
  });

  try {
    const result = await completeChat({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      maxTokens: 300,
      temperature: 0.3,
    });

    if (!result) {
      return NextResponse.json({
        reply: FALLBACK_REPLY,
        session_id,
        needs_handoff: true,
      });
    }

    const needsHandoff = classifyHandoff(result.text, message);
    const reply = stripHandoffMarker(result.text);

    return NextResponse.json({
      reply: needsHandoff
        ? `${reply}\n\nShare your phone or email below and our editing team will reach out.`
        : reply,
      session_id,
      needs_handoff: needsHandoff,
    });
  } catch (err) {
    console.error("[editheraphy/api/support/chat]", err);
    return NextResponse.json({
      reply:
        "Sorry, something went wrong. Please leave your contact details below or use our homepage contact form.",
      session_id,
      needs_handoff: true,
    });
  }
}
