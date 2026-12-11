import type { Order } from "@/types";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export interface ManualOrderEmailItem {
  label: string;
  quantity: number;
  subtotalCents: number;
}

// Used when STRIPE_SECRET_KEY isn't configured yet — the order is recorded
// for manual follow-up instead of a Stripe Checkout redirect.
export function manualOrderReceivedHtml(
  order: Order,
  items: ManualOrderEmailItem[],
): string {
  const name = escapeHtml(order.client_name);
  const itemRows = items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 0;color:#374151;">${escapeHtml(item.label)}</td>
        <td style="padding:8px 0;color:#374151;text-align:center;">${item.quantity}</td>
        <td style="padding:8px 0;color:#374151;text-align:right;">$${(item.subtotalCents / 100).toFixed(2)}</td>
      </tr>`,
    )
    .join("");

  const rush = order.rush_delivery
    ? `<tr><td colspan="2" style="padding:8px 0;color:#374151;">Rush delivery (+50%)</td><td style="padding:8px 0;color:#374151;text-align:right;">$${(order.rush_surcharge_cents / 100).toFixed(2)}</td></tr>`
    : "";

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/></head>
<body style="font-family:Inter,system-ui,sans-serif;background:#f9fafb;margin:0;padding:32px 16px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1);">
    <div style="background:#0A0E1A;padding:32px;text-align:center;">
      <h1 style="color:#fff;margin:0;font-size:22px;font-weight:700;">Order Received</h1>
      <p style="color:#2DD4BF;margin:8px 0 0;font-size:14px;">editheraphy.com</p>
    </div>
    <div style="padding:32px;">
      <p style="color:#374151;font-size:16px;">Hi ${name},</p>
      <p style="color:#374151;">We've recorded your order below. Our team will reach out by email within a few hours to confirm payment — once that's settled, your edits will be ready within <strong>24 hours</strong>.</p>

      <div style="background:#f3f4f6;border-radius:8px;padding:16px;margin:24px 0;">
        <p style="margin:0 0 4px;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.05em;">Order ID</p>
        <p style="margin:0;font-family:monospace;font-size:14px;color:#111827;">${order.id}</p>
      </div>

      <table style="width:100%;border-collapse:collapse;border-top:1px solid #e5e7eb;">
        <thead>
          <tr>
            <th style="padding:8px 0;text-align:left;font-size:12px;color:#6b7280;font-weight:500;">Service</th>
            <th style="padding:8px 0;text-align:center;font-size:12px;color:#6b7280;font-weight:500;">Qty</th>
            <th style="padding:8px 0;text-align:right;font-size:12px;color:#6b7280;font-weight:500;">Total</th>
          </tr>
        </thead>
        <tbody>${itemRows}${rush}</tbody>
        <tfoot>
          <tr style="border-top:2px solid #e5e7eb;">
            <td colspan="2" style="padding:12px 0;font-weight:700;color:#111827;">Estimated Total</td>
            <td style="padding:12px 0;font-weight:700;color:#FF5C4D;text-align:right;font-size:18px;">$${(order.amount_cents / 100).toFixed(2)}</td>
          </tr>
        </tfoot>
      </table>

      <p style="color:#374151;margin-top:24px;">We'll edit the files from your link: <a href="${order.file_link}" style="color:#2DD4BF;">${order.file_link}</a></p>
      <p style="color:#374151;">Questions? WhatsApp or email us and quote your order ID.</p>

      <a href="${process.env.NEXT_PUBLIC_SITE_URL}/orders/${order.id}"
         style="display:inline-block;margin-top:16px;background:#FF5C4D;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
        Track Order Status
      </a>
    </div>
    <div style="padding:16px 32px;border-top:1px solid #e5e7eb;text-align:center;">
      <p style="color:#9ca3af;font-size:12px;margin:0;">© 2025 Editheraphy Productions · editheraphy.com</p>
    </div>
  </div>
</body>
</html>`;
}
