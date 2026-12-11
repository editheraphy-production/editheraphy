import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";
import { recordLeadEvent } from "@tbc/crm";

const schema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  volume: z.enum(["lt50", "50to150", "150to300", "gt300"]),
  message: z.string().max(1000).optional(),
});

const VOLUME_LABELS: Record<string, string> = {
  lt50: "Under 50 images/week",
  "50to150": "50–150 images/week",
  "150to300": "150–300 images/week",
  gt300: "300+ images/week",
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = schema.parse(body);

    console.log("[editheraphy/contact]", {
      ...data,
      ts: new Date().toISOString(),
    });

    if (process.env.RESEND_API_KEY) {
      const notifyEmail =
        process.env.LEAD_NOTIFY_EMAIL ?? "thebraincordservices@gmail.com";
      await sendEmail({
        from: FROM_EMAIL,
        to: notifyEmail,
        replyTo: data.email,
        subject: `New free sample request — ${data.name}`,
        html: `<p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
<p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
<p><strong>Weekly volume:</strong> ${escapeHtml(VOLUME_LABELS[data.volume] ?? data.volume)}</p>
<p><strong>Message:</strong> ${data.message ? escapeHtml(data.message) : "—"}</p>`,
      }).catch((err) =>
        console.error("Failed to send lead notification email:", err),
      );
    }

    void recordLeadEvent({
      sourceApp: "editheraphy",
      leadType: "contact",
      contact: { fullName: data.name, email: data.email },
      sourcePath: "/",
      payload: {
        volume: data.volume,
        volumeLabel: VOLUME_LABELS[data.volume] ?? data.volume,
        message: data.message ?? null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid form data", issues: err.issues },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
