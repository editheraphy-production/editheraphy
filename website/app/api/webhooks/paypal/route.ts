import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase-server";
import { capturePayPalOrder, verifyPayPalWebhook } from "@/lib/paypal";
import { markOrderPaid } from "@/lib/payments";

// zod-api: exempt (PayPal-signed webhook — verifyPayPalWebhook() is the
// security boundary; payload shape is provider-defined, not user input)

interface PayPalWebhookEvent {
  event_type: string;
  resource: {
    id?: string;
    custom_id?: string;
    supplementary_data?: {
      related_ids?: { order_id?: string };
    };
    purchase_units?: Array<{
      custom_id?: string;
      reference_id?: string;
    }>;
  };
}

export async function POST(req: Request) {
  const rawBody = await req.text();

  // Never act on an unverified event — a forged PAYMENT.CAPTURE.COMPLETED
  // with an attacker-chosen custom_id would otherwise mark orders paid for
  // free. Without PAYPAL_WEBHOOK_ID, verification is impossible, so events
  // are acknowledged but ignored (capture-on-return covers payment instead).
  if (!process.env.PAYPAL_WEBHOOK_ID) {
    console.warn(
      "[paypal/webhook] PAYPAL_WEBHOOK_ID not set — event ignored (capture happens on /order/success return)",
    );
    return NextResponse.json({ ok: true });
  }

  const verified = await verifyPayPalWebhook(req.headers, rawBody).catch(
    () => false,
  );
  if (!verified) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: PayPalWebhookEvent;
  try {
    event = JSON.parse(rawBody) as PayPalWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (event.event_type === "CHECKOUT.ORDER.APPROVED") {
    const paypalOrderId = event.resource.id;
    if (!paypalOrderId) {
      return NextResponse.json({ ok: true });
    }

    const db = createServiceClient();
    const { data: order } = await db
      .from("edi_orders")
      .select("id, status")
      .eq("paypal_order_id", paypalOrderId)
      .single();

    if (order && order.status === "pending_payment") {
      try {
        const { captureId } = await capturePayPalOrder(paypalOrderId);
        await markOrderPaid(order.id, { paypal_capture_id: captureId });
      } catch (err) {
        // The return-page capture may have won the race — that's fine.
        if (!String(err).includes("ORDER_ALREADY_CAPTURED")) {
          console.error("[paypal/webhook] capture failed", err);
        }
      }
    }
  }

  if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
    const captureId = event.resource.id ?? "";
    const orderId =
      event.resource.custom_id ??
      event.resource.purchase_units?.[0]?.custom_id ??
      event.resource.purchase_units?.[0]?.reference_id;
    if (orderId) {
      await markOrderPaid(orderId, { paypal_capture_id: captureId });
    }
  }

  return NextResponse.json({ ok: true });
}
