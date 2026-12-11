import { BUSINESS_EMAIL } from "@/lib/business-contact";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";

const TBC_DATA_EMAIL = "ranaik@thebraincord.in";

const InquirySchema = z.object({
  listingSlug: z.string().min(1).max(120),
  listingTitle: z.string().min(1).max(200),
  name: z.string().min(1).max(100),
  email: z.string().email(),
  phone: z.string().max(30).optional(),
  message: z.string().min(10).max(2000),
});

export async function POST(req: Request) {
  const parsed = InquirySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { listingSlug, listingTitle, name, email, phone, message } =
    parsed.data;

  if (!process.env.RESEND_API_KEY) {
    console.info("[listings/inquiry]", parsed.data);
    return NextResponse.json({ ok: true });
  }

  const notifyEmail =
    process.env.LEAD_NOTIFY_EMAIL ?? BUSINESS_EMAIL;

  const html = `
    <p><strong>Listing:</strong> ${listingTitle} (/listings/${listingSlug})</p>
    <p><strong>Name:</strong> ${name}</p>
    <p><strong>Email:</strong> ${email}</p>
    ${phone ? `<p><strong>Phone:</strong> ${phone}</p>` : ""}
    <p><strong>Message:</strong></p>
    <p>${message.replace(/</g, "&lt;")}</p>
  `;

  await sendEmail({
    from: FROM_EMAIL,
    to: notifyEmail,
    cc: TBC_DATA_EMAIL,
    subject: `Listing inquiry — ${listingTitle}`,
    html,
  });

  return NextResponse.json({ ok: true });
}
