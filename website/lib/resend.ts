import { BUSINESS_EMAIL } from "@/lib/business-contact";
import { Resend } from "resend";
import type { CreateEmailOptions } from "resend";

// Server-only — never import in client components.
// Lazy to avoid build-time constructor failure when env var isn't set.
let _resend: Resend | null = null;
function getResend(): Resend {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY!);
  return _resend;
}

export const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL ?? "orders@thebraincord.in";

// Resend v4 resolves with { data: null, error } on API failures (unverified
// domain, bad key, rate limit) instead of throwing — surface those as thrown
// errors so every call site's .catch() logging actually fires.
export async function sendEmail(
  options: CreateEmailOptions,
  requestOptions?: Parameters<Resend["emails"]["send"]>[1],
) {
  const result = await getResend().emails.send(options, requestOptions);
  if (result.error) {
    throw new Error(
      `Resend send failed (${result.error.name}): ${result.error.message}`,
    );
  }
  return result;
}

const TBC_DATA_COLLECTION_EMAIL = "ranaik@thebraincord.in";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export interface SupportChatHandoffDetails {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  sessionId: string;
  conversationSummary?: string | null;
  sourcePath?: string | null;
}

export async function notifySupportChatHandoff(
  details: SupportChatHandoffDetails,
): Promise<void> {
  if (!process.env.RESEND_API_KEY) return;

  const notifyEmail =
    process.env.LEAD_NOTIFY_EMAIL ?? BUSINESS_EMAIL;

  const rows: string[] = [
    `<p><strong>Source:</strong> editheraphy support chat</p>`,
    `<p><strong>Session:</strong> ${escapeHtml(details.sessionId)}</p>`,
  ];

  if (details.name) {
    rows.push(`<p><strong>Name:</strong> ${escapeHtml(details.name)}</p>`);
  }
  if (details.email) {
    rows.push(`<p><strong>Email:</strong> ${escapeHtml(details.email)}</p>`);
  }
  if (details.phone) {
    rows.push(`<p><strong>Phone:</strong> ${escapeHtml(details.phone)}</p>`);
  }
  if (details.sourcePath) {
    rows.push(
      `<p><strong>Page:</strong> ${escapeHtml(details.sourcePath)}</p>`,
    );
  }
  if (details.conversationSummary) {
    rows.push(
      `<p><strong>Conversation:</strong></p><pre style="white-space:pre-wrap;font-family:monospace;font-size:12px">${escapeHtml(details.conversationSummary)}</pre>`,
    );
  }

  await sendEmail({
    from: FROM_EMAIL,
    to: notifyEmail,
    cc: TBC_DATA_COLLECTION_EMAIL,
    subject: `Support chat callback — ${escapeHtml(details.name ?? details.phone ?? details.email ?? "unknown")}`,
    html: rows.join("\n"),
  });
}
