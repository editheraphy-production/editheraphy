import { NextResponse } from "next/server";
import { SupportChatMessageSchema } from "@/lib/validations/support";
import { completeSupportChat } from "@/lib/support-chat";
import { EDITHERAPHY_SUPPORT_FAQ } from "@/lib/support-chat-faq";
import { isOverSupportChatRateLimit } from "@/lib/support-rate-limit";

const FALLBACK_REPLY =
  "Please use Talk to a human below or contact the studio for help with your editing project.";

const SYSTEM_PROMPT = `You are Edit, Editheraphy's real estate photo editing advisor.
Answer from the FAQ about editing services, HDR, staging, turnaround, and workflow.
For custom quotes or off-topic questions, offer a studio callback and include [HANDOFF].
Do not give legal or MLS compliance advice or request sensitive information.

${EDITHERAPHY_SUPPORT_FAQ}`;

export async function POST(request: Request) {
  const parsed = SupportChatMessageSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid chat message" }, { status: 422 });
  }

  const { message, session_id } = parsed.data;
  const handoff = () => NextResponse.json({
    reply: FALLBACK_REPLY,
    session_id,
    needs_handoff: true,
  });

  if (isOverSupportChatRateLimit(request)) return handoff();

  try {
    const result = await completeSupportChat(SYSTEM_PROMPT, message);
    if (!result) return handoff();
    const reply = result.replace(/\[HANDOFF\]/gi, "").trim();
    if (!reply) return handoff();
    return NextResponse.json({
      reply,
      session_id,
      needs_handoff: /\[HANDOFF\]/i.test(result),
    });
  } catch (err) {
    console.error("[support/chat]", err);
    return handoff();
  }
}
