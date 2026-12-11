import { BUSINESS_EMAIL } from "@/lib/business-contact";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";
import { formatCents } from "@/lib/pricing";

// TBC business routing (root CLAUDE.md): user/lead data always reaches
// ranaik@thebraincord.in in addition to the app's own operator address. These
// partner-network events are lead/user data, not payments.
const TBC_DATA_COLLECTION_EMAIL = "ranaik@thebraincord.in";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function operatorEmail(): string {
  return process.env.LEAD_NOTIFY_EMAIL ?? BUSINESS_EMAIL;
}

function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export interface AiRequestNotification {
  teamName: string;
  teamEmails: string[]; // provisioned editor logins on the team
  // The client's Editheraphy CODE NAME (never their real name) — this email
  // goes to the editing team.
  clientName: string | null;
  driveLink: string | null;
  editTypes: string[];
  instructions: string | null;
  submittedByClient: boolean; // true = photographer submitted, false = editor
}

// A new editing request landed. When a photographer submits, the editing team is
// the primary recipient — that is the whole point of the client portal: the
// editor learns about the work without the photographer having to email them.
// When an editor submits, only Editheraphy needs to know.
export async function notifyNewAiRequest(
  n: AiRequestNotification,
): Promise<void> {
  if (!process.env.RESEND_API_KEY) return;

  const rows: string[] = [
    `<p><strong>${escapeHtml(n.teamName)}</strong> has a new editing request.</p>`,
  ];
  if (n.clientName) {
    rows.push(
      `<p><strong>Client code:</strong> ${escapeHtml(n.clientName)}</p>`,
    );
  }
  if (n.driveLink) {
    rows.push(
      `<p><strong>Files:</strong> <a href="${escapeHtml(n.driveLink)}">${escapeHtml(n.driveLink)}</a></p>`,
    );
  }
  if (n.editTypes.length > 0) {
    rows.push(
      `<p><strong>Requested:</strong> ${escapeHtml(n.editTypes.join(", ").replace(/_/g, " "))}</p>`,
    );
  }
  if (n.instructions) {
    rows.push(
      `<p><strong>Notes:</strong><br/>${escapeHtml(n.instructions).replace(/\n/g, "<br/>")}</p>`,
    );
  }
  rows.push(
    `<p><a href="${siteUrl()}/partners/dashboard">Open the studio dashboard</a></p>`,
  );

  // Photographer submissions go TO the editing team (cc Editheraphy); editor
  // submissions go to Editheraphy only.
  const to =
    n.submittedByClient && n.teamEmails.length > 0
      ? n.teamEmails
      : [operatorEmail()];
  const cc =
    n.submittedByClient && n.teamEmails.length > 0
      ? [operatorEmail(), TBC_DATA_COLLECTION_EMAIL]
      : [TBC_DATA_COLLECTION_EMAIL];

  await sendEmail({
    from: FROM_EMAIL,
    to,
    cc,
    subject: `New editing request — ${n.clientName ?? n.teamName}`,
    html: rows.join("\n"),
  });
}

export interface InvoiceRequestNotification {
  teamName: string;
  requestedByEmail: string | null;
  servicesSummary: string;
  amountEstimateCents: number | null;
  notes: string | null;
}

// An editing team asked Editheraphy to raise an invoice. Ops fulfils this in
// apps/tbc-tools/invoice-generator — this email is the hand-off.
export async function notifyInvoiceRequest(
  n: InvoiceRequestNotification,
): Promise<void> {
  if (!process.env.RESEND_API_KEY) return;

  const rows: string[] = [
    `<p><strong>${escapeHtml(n.teamName)}</strong> requested an invoice.</p>`,
  ];
  if (n.requestedByEmail) {
    rows.push(
      `<p><strong>Requested by:</strong> ${escapeHtml(n.requestedByEmail)}</p>`,
    );
  }
  rows.push(
    `<p><strong>Services:</strong><br/>${escapeHtml(n.servicesSummary).replace(/\n/g, "<br/>")}</p>`,
  );
  if (n.amountEstimateCents != null) {
    rows.push(
      `<p><strong>Estimate:</strong> ${formatCents(n.amountEstimateCents)}</p>`,
    );
  }
  if (n.notes) {
    rows.push(`<p><strong>Notes:</strong> ${escapeHtml(n.notes)}</p>`);
  }
  rows.push(
    `<p>Generate it in the tbc-tools invoice generator, then mark the request sent in the admin console.</p>`,
  );

  await sendEmail({
    from: FROM_EMAIL,
    to: operatorEmail(),
    cc: [TBC_DATA_COLLECTION_EMAIL],
    subject: `Invoice request — ${n.teamName}`,
    html: rows.join("\n"),
  });
}
