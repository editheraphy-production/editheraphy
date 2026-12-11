import { NextResponse } from "next/server";
import { SupportChatMessageSchema } from "@/lib/validations/support";
import { completeSupportChat } from "@/lib/support-chat";
import { EDITHERAPHY_SUPPORT_FAQ } from "@/lib/support-chat-faq";
import { isOverSupportChatRateLimit } from "@/lib/support-rate-limit";

const FALLBACK_REPLY =
  "Connect with an editor to discuss your listing, or request a free sample to see how we edit your photos.";

const SYSTEM_PROMPT = `You are Edit, Editheraphy's real estate photo editing advisor.
Answer from the FAQ about editing services, HDR, staging, turnaround, and workflow.
Use plain text and keep the answer to two short sentences. End by offering either a free sample or a connection with an editor. Do not invent prices, features, links, or availability.
For custom quotes or off-topic questions, offer an editor callback and include [HANDOFF].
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
  const fallback = () => {
    const topic = message.toLowerCase();
    const reply = /sample|trial/.test(topic) ? "Share a few listing photos through our free sample form. You can review the edits before choosing a studio."
      : /turnaround|how long|rush/.test(topic) ? "Standard photo edits target 24 hours after we receive editable files. Connect with an editor to discuss a deadline."
      : /studio|team|choose an editor/.test(topic) ? "Explore our editing teams or request a callback to find a team that fits your style and schedule."
      : /hdr|which edit|staging/.test(topic) ? "Use HDR for bracketed interiors with bright windows. If you’re unsure which edits to order, send a free sample."
      : FALLBACK_REPLY;
    return NextResponse.json({ reply, session_id, needs_handoff: reply === FALLBACK_REPLY });
  };

  if (isOverSupportChatRateLimit(request)) return fallback();

  try {
    const result = await completeSupportChat(SYSTEM_PROMPT, message);
    if (!result) return fallback();
    const reply = result.replace(/\[HANDOFF\]/gi, "").trim();
    if (!reply) return fallback();
    return NextResponse.json({
      reply,
      session_id,
      needs_handoff: /\[HANDOFF\]/i.test(result),
    });
  } catch (err) {
    console.warn("[support/chat] Live provider unavailable", err instanceof Error ? err.name : "unknown");
    return fallback();
  }
}
