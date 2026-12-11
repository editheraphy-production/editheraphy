// Server-only — shared payment finalization used by the PayPal/Stripe
// webhooks AND the PayPal return-from-checkout capture on /order/success.
// All paths are idempotent: an order only transitions pending_payment → paid
// once, no matter how many times capture/webhook/return-page fire.

import { createServiceClient } from "@/lib/supabase-server";
import { capturePayPalOrder } from "@/lib/paypal";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";
import { orderConfirmationHtml } from "@/lib/email/confirmation";
import { notifyOperatorOrderEvent } from "@/lib/email/operator-notify";
import { teamEditorEmails } from "@/lib/portal-session";
import { notifyTeamOrderPaid } from "@/lib/email/sample-notify";
import { itemsSummary, orderRef } from "@/lib/studio-orders";
import type { Order, OrderItem } from "@/types";

export type MarkPaidResult = "paid" | "already_paid" | "not_found";

interface PaymentFields {
  paypal_capture_id?: string;
  stripe_payment_intent?: string;
}

// Transitions an order to paid exactly once (guarded by the
// status = pending_payment filter) and sends the client confirmation +
// operator notification emails. Emails no-op when Resend isn't configured.
export async function markOrderPaid(
  orderId: string,
  fields: PaymentFields,
): Promise<MarkPaidResult> {
  const db = createServiceClient();

  const { data: updated } = await db
    .from("edi_orders")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      ...fields,
    })
    .eq("id", orderId)
    .eq("status", "pending_payment")
    .select("*, edi_order_items(*)")
    .single();

  if (!updated) {
    // Either the order doesn't exist or another path already marked it paid.
    const { data: existing } = await db
      .from("edi_orders")
      .select("id, status")
      .eq("id", orderId)
      .single();
    return existing ? "already_paid" : "not_found";
  }

  const order = updated as Order & { order_items: OrderItem[] };

  if (process.env.RESEND_API_KEY) {
    await sendEmail({
      from: FROM_EMAIL,
      to: order.client_email,
      subject: "Payment Confirmed — Editheraphy",
      html: orderConfirmationHtml(order),
    }).catch((err) =>
      console.error("[payments] confirmation email failed", err),
    );
    await notifyOperatorOrderEvent(order, "paid").catch((err) =>
      console.error("[payments] operator notification failed", err),
    );
  }

  await notifyStudioOfPaidOrder(updated).catch((err) =>
    console.error("[payments] studio notification failed", err),
  );

  return "paid";
}

// The matched studio hears about paid work by CODE only — no client identity,
// no price.
async function notifyStudioOfPaidOrder(
  order: Order & {
    assigned_team_id?: string | null;
    partner_client_id?: string | null;
    edi_order_items?: { service_type: string; quantity: number }[];
  },
): Promise<void> {
  if (!order.assigned_team_id || !order.partner_client_id) return;
  const db = createServiceClient();
  const [{ data: client }, teamEmails] = await Promise.all([
    db
      .from("edi_partner_clients")
      .select("code_name")
      .eq("id", order.partner_client_id)
      .maybeSingle(),
    teamEditorEmails(db, order.assigned_team_id),
  ]);
  await notifyTeamOrderPaid({
    teamEmails,
    orderRef: orderRef(order.id),
    clientCode: client?.code_name ?? "client",
    itemsSummary: itemsSummary(order.edi_order_items),
    rush: order.rush_delivery,
    eveningWindow: order.evening_window,
  });
}

export type PayPalReturnResult = "paid" | "already_paid" | "failed";

// Captures a PayPal order when the buyer lands back on /order/success.
// This is the primary capture path — the webhook is a backstop, not a
// requirement, so payments complete even before PAYPAL_WEBHOOK_ID is set up.
export async function capturePayPalReturn(
  orderId: string,
  paypalOrderId: string,
): Promise<PayPalReturnResult> {
  const db = createServiceClient();
  const { data: order } = await db
    .from("edi_orders")
    .select("id, status, paypal_order_id")
    .eq("id", orderId)
    .single();

  // The token must match the PayPal order id we stored at creation —
  // a mismatched/forged token gets no state change and no detail leak.
  if (!order || order.paypal_order_id !== paypalOrderId) return "failed";
  if (order.status !== "pending_payment") return "already_paid";

  try {
    const { captureId } = await capturePayPalOrder(paypalOrderId);
    const result = await markOrderPaid(orderId, {
      paypal_capture_id: captureId,
    });
    return result === "not_found" ? "failed" : result;
  } catch (err) {
    // The webhook may have captured first — PayPal rejects double captures.
    if (String(err).includes("ORDER_ALREADY_CAPTURED")) {
      const result = await markOrderPaid(orderId, {});
      return result === "not_found" ? "failed" : result;
    }
    console.error("[payments] PayPal return capture failed", err);
    const { data: full } = await db
      .from("edi_orders")
      .select("*, edi_order_items(*)")
      .eq("id", orderId)
      .single();
    if (full) {
      await notifyOperatorOrderEvent(
        full as Order,
        "payment_issue",
        "Buyer approved PayPal checkout but capture failed. Check the PayPal dashboard and follow up with the client.",
      ).catch(() => undefined);
    }
    return "failed";
  }
}
