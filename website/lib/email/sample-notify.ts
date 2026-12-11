import { BUSINESS_EMAIL } from "@/lib/business-contact";
import "server-only";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";
import { SITE_URL } from "@/lib/site-url";
import {
  SAMPLE_SERVICE_LABELS,
  WEEKLY_VOLUME_LABELS,
  escapeHtml,
  type SampleRequestRow,
  type SampleService,
} from "@/lib/samples";

// Sample-matching + messaging emails. Every function no-ops without
// RESEND_API_KEY — the DB row is the source of truth, email is a nudge.
//
// PRIVACY: functions whose name contains "Team" are addressed to editing
// teams and must only ever receive the client CODE — never a name, email,
// phone or business. Their parameter types enforce that by not accepting one.

// Root CLAUDE.md: user/lead data always also reaches ranaik@.
const TBC_DATA_COLLECTION_EMAIL = "ranaik@thebraincord.in";

function operatorEmail(): string {
  return process.env.LEAD_NOTIFY_EMAIL ?? BUSINESS_EMAIL;
}

function enabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function servicesText(services: string[]): string {
  return services
    .map((s) => SAMPLE_SERVICE_LABELS[s as SampleService] ?? s)
    .join(", ");
}

function link(url: string, label?: string): string {
  const safe = escapeHtml(url);
  return `<a href="${safe}">${label ? escapeHtml(label) : safe}</a>`;
}

function multiline(s: string): string {
  return escapeHtml(s).replace(/\n/g, "<br/>");
}

async function safeSend(
  label: string,
  options: Parameters<typeof sendEmail>[0],
): Promise<void> {
  try {
    await sendEmail(options);
  } catch (err) {
    console.error(`[samples/email] ${label} failed:`, err);
  }
}

// ── Editheraphy (operator) ───────────────────────────────────────────────────

export async function notifyOperatorSampleRequested(
  sample: SampleRequestRow,
  requestedTeamName: string | null,
): Promise<void> {
  if (!enabled()) return;
  const rows = [
    `<p><strong>New free-sample request</strong> — client code <strong>${escapeHtml(sample.client_code)}</strong></p>`,
    `<p><strong>Requested studio:</strong> ${requestedTeamName ? escapeHtml(requestedTeamName) : "No preference — Editheraphy to match"}</p>`,
    `<p><strong>Photographer:</strong> ${escapeHtml(sample.photographer_name)} &lt;${escapeHtml(sample.photographer_email)}&gt;</p>`,
  ];
  if (sample.business_name)
    rows.push(
      `<p><strong>Business:</strong> ${escapeHtml(sample.business_name)}</p>`,
    );
  if (sample.phone)
    rows.push(`<p><strong>Phone:</strong> ${escapeHtml(sample.phone)}</p>`);
  if (sample.weekly_volume)
    rows.push(
      `<p><strong>Volume:</strong> ${escapeHtml(WEEKLY_VOLUME_LABELS[sample.weekly_volume])}</p>`,
    );
  rows.push(
    `<p><strong>Edits:</strong> ${escapeHtml(servicesText(sample.services))}</p>`,
    `<p><strong>Files:</strong> ${link(sample.file_link)}</p>`,
  );
  if (sample.style_notes)
    rows.push(
      `<p><strong>Notes:</strong><br/>${multiline(sample.style_notes)}</p>`,
    );
  const utm = Object.entries(sample.attribution ?? {});
  if (utm.length > 0)
    rows.push(
      `<p><strong>Attribution:</strong> ${escapeHtml(utm.map(([k, v]) => `${k}=${v}`).join(" · "))}</p>`,
    );
  rows.push(
    `<p>${link(`${SITE_URL}/admin/samples/${sample.id}`, "Assign it to a studio in the admin console →")}</p>`,
  );

  await safeSend("operator requested", {
    from: FROM_EMAIL,
    to: operatorEmail(),
    cc: [TBC_DATA_COLLECTION_EMAIL],
    replyTo: sample.photographer_email,
    subject: `Sample request ${sample.client_code} → ${requestedTeamName ?? "match me"} — ${sample.photographer_name}`,
    html: rows.join("\n"),
  });
}

export async function notifyOperatorTeamDelivered(args: {
  sampleId: string;
  clientCode: string;
  teamName: string;
  deliveryLink: string;
  notes: string | null;
}): Promise<void> {
  if (!enabled()) return;
  await safeSend("operator team delivered", {
    from: FROM_EMAIL,
    to: operatorEmail(),
    subject: `QC needed — ${args.teamName} delivered sample ${args.clientCode}`,
    html: [
      `<p><strong>${escapeHtml(args.teamName)}</strong> delivered the edited sample for <strong>${escapeHtml(args.clientCode)}</strong>.</p>`,
      `<p><strong>Edited files:</strong> ${link(args.deliveryLink)}</p>`,
      args.notes
        ? `<p><strong>Team notes:</strong><br/>${multiline(args.notes)}</p>`
        : "",
      `<p>${link(`${SITE_URL}/admin/samples/${args.sampleId}`, "Review and send to the photographer →")}</p>`,
    ].join("\n"),
  });
}

export async function notifyOperatorSampleDecision(args: {
  sample: SampleRequestRow;
  teamName: string | null;
  decision: "approve" | "request_changes";
  feedback: string | null;
  inviteNote?: string | null;
}): Promise<void> {
  if (!enabled()) return;
  const approved = args.decision === "approve";
  await safeSend("operator decision", {
    from: FROM_EMAIL,
    to: operatorEmail(),
    cc: [TBC_DATA_COLLECTION_EMAIL],
    subject: approved
      ? `Matched! ${args.sample.photographer_name} approved ${args.teamName ?? "their studio"} (${args.sample.client_code})`
      : `Revision requested on sample ${args.sample.client_code}`,
    html: [
      `<p><strong>${escapeHtml(args.sample.photographer_name)}</strong> &lt;${escapeHtml(args.sample.photographer_email)}&gt; ${approved ? "approved" : "asked for changes on"} the sample from <strong>${escapeHtml(args.teamName ?? "—")}</strong>.</p>`,
      args.feedback
        ? `<p><strong>Feedback:</strong><br/>${multiline(args.feedback)}</p>`
        : "",
      approved
        ? `<p>A client record (code ${escapeHtml(args.sample.client_code)}) is now linked to the studio. Their future orders route to it automatically.</p>`
        : "",
      args.inviteNote
        ? `<p><strong>Portal access:</strong> ${escapeHtml(args.inviteNote)}${/manually|FAILED/.test(args.inviteNote) ? ` ${link(`${SITE_URL}/admin/partners`, "Partner logins →")}` : ""}</p>`
        : "",
      `<p>${link(`${SITE_URL}/admin/samples/${args.sample.id}`, "Open in admin →")}</p>`,
    ].join("\n"),
  });
}

// ── Photographer ─────────────────────────────────────────────────────────────

export async function sendSampleReceivedToPhotographer(
  sample: SampleRequestRow,
  requestedTeamName: string | null,
): Promise<void> {
  if (!enabled()) return;
  const url = `${SITE_URL}/samples/${sample.public_token}`;
  await safeSend("photographer received", {
    from: FROM_EMAIL,
    to: sample.photographer_email,
    subject: "We've got your free sample — Editheraphy",
    html: [
      `<p>Hi ${escapeHtml(sample.photographer_name.split(" ")[0] ?? "there")},</p>`,
      `<p>Thanks for sending your photos. ${
        requestedTeamName
          ? `We've recorded <strong>${escapeHtml(requestedTeamName)}</strong> as your preferred studio and will confirm availability.`
          : "We're choosing the partner studio whose style best fits your work."
      } Most samples are back within 24 hours.</p>`,
      `<p>Your identity stays private — the studio works from an anonymous client code, and you approve their work before any match is made.</p>`,
      `<p>${link(url, "Track your sample →")}</p>`,
      `<p>— Editheraphy</p>`,
    ].join("\n"),
  });
}

export async function sendSampleReadyToPhotographer(args: {
  sample: SampleRequestRow;
  teamName: string | null;
  note: string | null;
}): Promise<void> {
  if (!enabled()) return;
  const url = `${SITE_URL}/samples/${args.sample.public_token}`;
  await safeSend("photographer ready", {
    from: FROM_EMAIL,
    to: args.sample.photographer_email,
    cc: [TBC_DATA_COLLECTION_EMAIL],
    subject: "Your edited sample is ready to review",
    html: [
      `<p>Hi ${escapeHtml(args.sample.photographer_name.split(" ")[0] ?? "there")},</p>`,
      `<p>${args.teamName ? `<strong>${escapeHtml(args.teamName)}</strong> has` : "Your studio has"} finished your sample and it has passed Editheraphy quality check.</p>`,
      args.note ? `<p>${multiline(args.note)}</p>` : "",
      `<p>${link(url, "Review the edits and approve or request changes →")}</p>`,
      `<p>Approve, and every future order routes to the same studio so your look stays consistent.</p>`,
      `<p>— Editheraphy</p>`,
    ].join("\n"),
  });
}

export async function sendClientPortalInvite(args: {
  to: string;
  name: string;
  teamName: string | null;
  // One-click link for a brand-new login; null → they already have an account.
  loginUrl: string | null;
}): Promise<void> {
  if (!enabled()) return;
  const studio = args.teamName ?? "your studio";
  await safeSend("photographer portal invite", {
    from: FROM_EMAIL,
    to: args.to,
    subject: `You're matched with ${studio} — your Editheraphy portal is ready`,
    html: [
      `<p>Hi ${escapeHtml(args.name.split(" ")[0] ?? "there")},</p>`,
      `<p>You're now matched with <strong>${escapeHtml(studio)}</strong>. Every order you place routes to the same studio, so your look stays consistent.</p>`,
      `<p>In your portal you can send new shoots and message ${escapeHtml(studio)} directly — your contact details always stay private.</p>`,
      args.loginUrl
        ? `<p>${link(args.loginUrl, "Open my portal (one-click sign-in) →")}</p><p style="color:#64748b;font-size:12px">This link works once and expires soon. Later, sign in at ${link(`${SITE_URL}/signin`)} with Google using this email.</p>`
        : `<p>${link(`${SITE_URL}/signin`, "Sign in to your portal →")}</p>`,
      `<p>${link(`${SITE_URL}/order`, "Place your first order →")}</p>`,
      `<p>— Editheraphy</p>`,
    ].join("\n"),
  });
}

// ── Editing team (CODE ONLY — never client identity) ─────────────────────────

export async function notifyTeamSampleAssigned(args: {
  teamEmails: string[];
  teamName: string;
  clientCode: string;
  services: string[];
  styleNotes: string | null;
  fileLink: string;
}): Promise<void> {
  if (!enabled() || args.teamEmails.length === 0) return;
  await safeSend("team assigned", {
    from: FROM_EMAIL,
    to: args.teamEmails,
    // bcc so the operator copy is invisible to the team.
    bcc: [operatorEmail()],
    subject: `New sample for ${args.teamName} — client ${args.clientCode}`,
    html: [
      `<p>Editheraphy assigned you a free sample for client <strong>${escapeHtml(args.clientCode)}</strong>.</p>`,
      `<p><strong>Edits:</strong> ${escapeHtml(servicesText(args.services))}</p>`,
      `<p><strong>Files:</strong> ${link(args.fileLink)}</p>`,
      args.styleNotes
        ? `<p><strong>Style notes:</strong><br/>${multiline(args.styleNotes)}</p>`
        : "",
      `<p>Upload your edits to a shared folder and submit the link from the ${link(`${SITE_URL}/partners/dashboard`, "studio dashboard")}. Editheraphy QCs it before the client sees it.</p>`,
    ].join("\n"),
  });
}

export async function notifyTeamSampleRevision(args: {
  teamEmails: string[];
  clientCode: string;
  feedback: string | null;
}): Promise<void> {
  if (!enabled() || args.teamEmails.length === 0) return;
  await safeSend("team revision", {
    from: FROM_EMAIL,
    to: args.teamEmails,
    bcc: [operatorEmail()],
    subject: `Revision requested — client ${args.clientCode}`,
    html: [
      `<p>Client <strong>${escapeHtml(args.clientCode)}</strong> asked for changes on their sample.</p>`,
      args.feedback
        ? `<p><strong>Feedback:</strong><br/>${multiline(args.feedback)}</p>`
        : "",
      `<p>${link(`${SITE_URL}/partners/dashboard`, "Open the studio dashboard →")}</p>`,
    ].join("\n"),
  });
}

export async function notifyTeamSampleApproved(args: {
  teamEmails: string[];
  clientCode: string;
}): Promise<void> {
  if (!enabled() || args.teamEmails.length === 0) return;
  await safeSend("team approved", {
    from: FROM_EMAIL,
    to: args.teamEmails,
    bcc: [operatorEmail()],
    subject: `You've been matched with client ${args.clientCode}`,
    html: [
      `<p>Client <strong>${escapeHtml(args.clientCode)}</strong> approved your sample — they're now your client on Editheraphy.</p>`,
      `<p>Their orders will route to your studio, and you can message them from the ${link(`${SITE_URL}/partners/dashboard`, "studio dashboard")}.</p>`,
    ].join("\n"),
  });
}

// ── Messaging ────────────────────────────────────────────────────────────────

export async function notifyNewMessage(args: {
  to: string[];
  fromLabel: string;
  dashboardPath: "/partners/dashboard" | "/client-portal";
}): Promise<void> {
  if (!enabled() || args.to.length === 0) return;
  // No message body in the email: the thread lives on-platform, which keeps
  // conversation (and any files discussed) inside Editheraphy.
  await safeSend("message", {
    from: FROM_EMAIL,
    to: args.to,
    subject: `New message from ${args.fromLabel} on Editheraphy`,
    html: [
      `<p>You have a new message from <strong>${escapeHtml(args.fromLabel)}</strong>.</p>`,
      `<p>${link(`${SITE_URL}${args.dashboardPath}`, "Read and reply →")}</p>`,
    ].join("\n"),
  });
}

// ── Studio orders (CODE ONLY, NO PRICES) ─────────────────────────────────────

export async function notifyTeamOrderPaid(args: {
  teamEmails: string[];
  orderRef: string;
  clientCode: string;
  itemsSummary: string;
  rush: boolean;
  eveningWindow: boolean;
}): Promise<void> {
  if (!enabled() || args.teamEmails.length === 0) return;
  await safeSend("team order paid", {
    from: FROM_EMAIL,
    to: args.teamEmails,
    bcc: [operatorEmail()],
    subject: `${args.rush ? "RUSH — " : ""}New order ${args.orderRef} from client ${args.clientCode}`,
    html: [
      `<p>Client <strong>${escapeHtml(args.clientCode)}</strong> placed order <strong>${escapeHtml(args.orderRef)}</strong>.</p>`,
      `<p><strong>Work:</strong> ${escapeHtml(args.itemsSummary)}</p>`,
      args.rush ? `<p><strong>Rush delivery</strong> — 6–8 hour SLA.</p>` : "",
      args.eveningWindow
        ? `<p><strong>Evening window</strong> — deliver by US morning.</p>`
        : "",
      `<p>Files, notes and the hand-off form are in the ${link(`${SITE_URL}/partners/dashboard`, "studio dashboard")}.</p>`,
    ].join("\n"),
  });
}

export async function notifyOperatorTeamOrderDelivered(args: {
  orderId: string;
  orderRef: string;
  clientCode: string;
  teamName: string;
  deliveryLink: string;
  notes: string | null;
}): Promise<void> {
  if (!enabled()) return;
  await safeSend("operator team order delivered", {
    from: FROM_EMAIL,
    to: operatorEmail(),
    subject: `QC needed — ${args.teamName} delivered order ${args.orderRef} (${args.clientCode})`,
    html: [
      `<p><strong>${escapeHtml(args.teamName)}</strong> delivered order ${escapeHtml(args.orderRef)} for ${escapeHtml(args.clientCode)}.</p>`,
      `<p><strong>Edited files:</strong> ${link(args.deliveryLink)}</p>`,
      args.notes
        ? `<p><strong>Team notes:</strong><br/>${multiline(args.notes)}</p>`
        : "",
      `<p>${link(`${SITE_URL}/admin/orders/${args.orderId}`, "QC and deliver to the client →")}</p>`,
    ].join("\n"),
  });
}
