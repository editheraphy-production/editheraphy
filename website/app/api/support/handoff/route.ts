import { NextResponse } from "next/server";
import { SupportHandoffSchema } from "@/lib/validations/support";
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

  if (!process.env.RESEND_API_KEY || !process.env.LEAD_NOTIFY_EMAIL) {
    return NextResponse.json({ error: "Callbacks are unavailable. Please use the contact page." }, { status: 503 });
  }

  try {
    await notifySupportChatHandoff({
      sessionId: session_id,
      name,
      email,
      phone,
      conversationSummary: conversation_summary,
      sourcePath: source_path,
    });
  } catch (err) {
    console.error("[support/handoff] notification failed", err);
    return NextResponse.json({ error: "Could not send your callback request. Please try again." }, { status: 502 });
  }

  return NextResponse.json({
    ok: true,
    message:
      "Thanks! Our editing team will reach out by phone or email as soon as possible.",
  });
}
