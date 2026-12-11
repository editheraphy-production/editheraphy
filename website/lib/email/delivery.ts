import type { Order } from "@/types";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function deliveryEmailHtml(order: Order): string {
  const name = escapeHtml(order.client_name);
  const notes = order.delivery_notes ? escapeHtml(order.delivery_notes) : null;

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/></head>
<body style="font-family:Inter,system-ui,sans-serif;background:#f9fafb;margin:0;padding:32px 16px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1);">
    <div style="background:#0A0E1A;padding:32px;text-align:center;">
      <h1 style="color:#2DD4BF;margin:0;font-size:22px;font-weight:700;">✓ Your Edits Are Ready</h1>
      <p style="color:#9ca3af;margin:8px 0 0;font-size:14px;">editheraphy.com</p>
    </div>
    <div style="padding:32px;">
      <p style="color:#374151;font-size:16px;">Hi ${name},</p>
      <p style="color:#374151;font-size:16px;">Great news — your edited files are ready for download.</p>

      <a href="${order.delivery_link}"
         style="display:block;margin:24px 0;background:#2DD4BF;color:#0A0E1A;padding:16px 24px;border-radius:8px;text-decoration:none;font-weight:700;text-align:center;font-size:16px;">
        Download Edited Files →
      </a>

      ${notes ? `<p style="color:#374151;background:#f3f4f6;padding:16px;border-radius:8px;">${notes}</p>` : ""}

      <p style="color:#6b7280;font-size:14px;margin-top:24px;">Order ID: <code>${order.id}</code></p>
      <p style="color:#374151;">Happy with the results? Reply to this email or leave us a review — it helps us grow.</p>
      <p style="color:#374151;">Ready for your next listing? <a href="${process.env.NEXT_PUBLIC_SITE_URL}/order" style="color:#FF5C4D;font-weight:600;">Place another order →</a></p>
    </div>
    <div style="padding:16px 32px;border-top:1px solid #e5e7eb;text-align:center;">
      <p style="color:#9ca3af;font-size:12px;margin:0;">© 2025 Editheraphy Productions · editheraphy.com</p>
    </div>
  </div>
</body>
</html>`;
}
