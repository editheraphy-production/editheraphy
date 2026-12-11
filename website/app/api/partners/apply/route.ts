import { BUSINESS_EMAIL } from "@/lib/business-contact";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";
import { createServiceClient } from "@/lib/supabase-server";
import {
  PartnerApplySchema,
  TEAM_SIZE_LABELS,
  EXPERIENCE_LABELS,
} from "@/lib/validations/partner";

const TBC_DATA_COLLECTION_EMAIL = "ranaik@thebraincord.in";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const data = PartnerApplySchema.parse(body);

    const db = createServiceClient();
    const { error: insertError } = await db
      .from("edi_partner_applications")
      .insert({
        team_name: data.teamName,
        contact_name: data.contactName,
        email: data.email,
        phone: data.phone ?? null,
        portfolio_link: data.portfolioLink,
        team_size: data.teamSize,
        experience_years: data.experienceYears,
        message: data.message ?? null,
      });

    // 23505 = unique_violation on the open-application-per-email index.
    if (insertError?.code === "23505") {
      return NextResponse.json({ ok: true });
    }
    if (insertError) {
      console.error("[partners/apply] queue insert failed:", insertError);
      return NextResponse.json(
        { error: "Could not record your application. Please try again." },
        { status: 500 },
      );
    }

    if (process.env.RESEND_API_KEY) {
      const notifyEmail =
        process.env.LEAD_NOTIFY_EMAIL ?? BUSINESS_EMAIL;
      await sendEmail({
        from: FROM_EMAIL,
        to: notifyEmail,
        cc: TBC_DATA_COLLECTION_EMAIL,
        replyTo: data.email,
        subject: `Editor team application — ${data.teamName}`,
        html: `<p><strong>Team:</strong> ${escapeHtml(data.teamName)}</p>
<p><strong>Contact:</strong> ${escapeHtml(data.contactName)} &lt;${escapeHtml(data.email)}&gt;${data.phone ? ` · ${escapeHtml(data.phone)}` : ""}</p>
<p><strong>Portfolio:</strong> <a href="${escapeHtml(data.portfolioLink)}">${escapeHtml(data.portfolioLink)}</a></p>
<p><strong>Team size:</strong> ${TEAM_SIZE_LABELS[data.teamSize]}</p>
<p><strong>RE editing experience:</strong> ${EXPERIENCE_LABELS[data.experienceYears]}</p>
<p><strong>Message:</strong> ${data.message ? escapeHtml(data.message) : "—"}</p>
<p>Open the editor applications queue to review this submission.</p>`,
      }).catch((err) =>
        console.error("[partners/apply] notification email failed:", err),
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Check the highlighted application fields.", fields: err.flatten().fieldErrors },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
