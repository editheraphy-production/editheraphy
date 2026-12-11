import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";
import { createServiceClient } from "@/lib/supabase-server";
import { recordLeadEvent } from "@tbc/crm";
import {
  PartnerApplySchema,
  TEAM_SIZE_LABELS,
  EXPERIENCE_LABELS,
} from "@/lib/validations/partner";

// Editor-team join applications (supply side — not client leads).
//
// The application row in edi_partner_applications is the one that matters: it
// is the approval queue /admin/applications reads, and an editor cannot sign
// in until it is approved. The CRM record and the operator email remain as
// independent best-effort channels, so neither can lose an application — but
// unlike before, an email failure no longer means the application exists
// nowhere.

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
    const body = await req.json();
    const data = PartnerApplySchema.parse(body);

    console.log("[editheraphy/partners/apply]", {
      teamName: data.teamName,
      email: data.email,
      ts: new Date().toISOString(),
    });

    // The queue write is the one channel allowed to fail loudly: if the
    // application isn't recorded, the applicant would wait on a review that
    // can never happen. A duplicate is not an error — it means they already
    // applied, which is exactly what the pending screen tells them.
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
    if (insertError && insertError.code !== "23505") {
      console.error("[partners/apply] queue insert failed:", insertError);
      return NextResponse.json(
        { error: "Could not record your application. Please try again." },
        { status: 500 },
      );
    }

    if (process.env.RESEND_API_KEY) {
      const notifyEmail =
        process.env.LEAD_NOTIFY_EMAIL ?? "thebraincordservices@gmail.com";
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
<p>Next step: send the standard 10-image RAW test set before any client exposure.</p>`,
      }).catch((err) =>
        console.error("[partners/apply] notification email failed:", err),
      );
    }

    void recordLeadEvent({
      sourceApp: "editheraphy",
      leadType: "partner_application",
      contact: {
        fullName: data.contactName,
        email: data.email,
        phone: data.phone ?? null,
      },
      sourcePath: "/editors",
      payload: {
        teamName: data.teamName,
        portfolioLink: data.portfolioLink,
        teamSize: TEAM_SIZE_LABELS[data.teamSize],
        experienceYears: EXPERIENCE_LABELS[data.experienceYears],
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
