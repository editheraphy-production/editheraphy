import { BUSINESS_EMAIL } from "@/lib/business-contact";
import type { Order } from "@/types";
import { SERVICE_LABELS, formatCents } from "@/lib/pricing";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";

// TBC business-manager routing: user/lead data always cc's ranaik@;
// payment confirmations additionally cc admin@ (per owner override 2026-08-02 —
// monorepo default is ashok.naik@, editheraphy specifically routes to admin@).
const TBC_DATA_COLLECTION_EMAIL = "ranaik@thebraincord.in";
const TBC_PAYMENTS_EMAIL = "admin@thebraincord.in";

export type OperatorOrderEvent = "manual_order" | "paid" | "payment_issue";

const EVENT_SUBJECT: Record<OperatorOrderEvent, string> = {
  manual_order: "New order (manual payment follow-up needed)",
  paid: "Payment received — start editing",
  payment_issue: "Payment capture FAILED — action needed",
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Emails the operator (LEAD_NOTIFY_EMAIL) about a new order / payment event so
// orders never sit unseen in the admin dashboard. No-ops when Resend is not
// configured — the order itself is always recorded in the database regardless.
export async function notifyOperatorOrderEvent(
  order: Order,
  event: OperatorOrderEvent,
  detail?: string,
): Promise<void> {
  if (!process.env.RESEND_API_KEY) return;

  const notifyEmail =
    process.env.LEAD_NOTIFY_EMAIL ?? BUSINESS_EMAIL;
  const cc =
    event === "manual_order"
      ? [TBC_DATA_COLLECTION_EMAIL]
      : [TBC_DATA_COLLECTION_EMAIL, TBC_PAYMENTS_EMAIL];

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const itemRows = (order.order_items ?? [])
    .map(
      (item) =>
        `<li>${SERVICE_LABELS[item.service_type]} × ${item.quantity} — ${formatCents(item.subtotal_cents)}</li>`,
    )
    .join("");

  const rows: string[] = [
    `<p><strong>Order:</strong> <a href="${siteUrl}/admin/orders/${order.id}">${order.id}</a></p>`,
    `<p><strong>Client:</strong> ${escapeHtml(order.client_name)} &lt;${escapeHtml(order.client_email)}&gt;</p>`,
    `<p><strong>Total:</strong> ${formatCents(order.amount_cents)}${order.rush_delivery ? " (incl. rush +50%)" : ""}</p>`,
  ];
  if (itemRows) rows.push(`<ul>${itemRows}</ul>`);
  rows.push(
    `<p><strong>Files:</strong> <a href="${escapeHtml(order.file_link)}">${escapeHtml(order.file_link)}</a></p>`,
  );
  if (order.special_notes) {
    rows.push(
      `<p><strong>Notes:</strong> ${escapeHtml(order.special_notes)}</p>`,
    );
  }
  if (order.evening_window) {
    rows.push(
      `<p><strong>Evening window</strong> — morning delivery target</p>`,
    );
  }
  if (order.rush_delivery) {
    rows.push(`<p><strong>Rush delivery</strong> — 6–8 hr SLA</p>`);
  }
  if (event === "manual_order") {
    rows.push(
      `<p>No payment provider is configured (or the client chose manual). <strong>Email the client to collect payment</strong>, then move the order forward in the admin dashboard.</p>`,
    );
  }
  if (detail)
    rows.push(`<p><strong>Detail:</strong> ${escapeHtml(detail)}</p>`);

  await sendEmail({
    from: FROM_EMAIL,
    to: notifyEmail,
    cc,
    subject: `${EVENT_SUBJECT[event]} — ${formatCents(order.amount_cents)} · ${escapeHtml(order.client_name)}`,
    html: rows.join("\n"),
  });
}
