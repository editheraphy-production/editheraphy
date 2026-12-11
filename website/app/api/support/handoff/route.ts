import { NextResponse } from "next/server";
import { SupportHandoffSchema } from "@tbc/support-chat";
import { notifySupportChatHandoff } from "@/lib/resend";

export async function POST(request: Request) {
  const parsed = SupportHandoffSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 422 },
    );
  }

  const { session_id, name, email, phone, conversation_summary, source_path } =
    parsed.data;

  notifySupportChatHandoff({
    sessionId: session_id,
    name,
    email,
    phone,
    conversationSummary: conversation_summary,
    sourcePath: source_path,
  }).catch((err) =>
    console.error("[editheraphy/api/support/handoff] notify failed", err),
  );

  return NextResponse.json({
    ok: true,
    message:
      "Thanks! Our editing team will reach out by phone or email as soon as possible.",
  });
}
