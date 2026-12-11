import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { markOrderPaid } from "@/lib/payments";
import { confirmWorksetPayment } from "@/lib/worksets/payments";

// zod-api: exempt (Stripe-signed webhook — constructEvent() signature
// verification is the security boundary; payload shape is provider-defined)
// Raw body required for Stripe signature verification — no JSON middleware
export const runtime = "nodejs";

export async function POST(req: Request) {
  const rawBody = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event;
  try {
    event = getStripe().webhooks.constructEvent(
      rawBody,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object;
  if (session.metadata?.workset_id) {
    try {
      await confirmWorksetPayment(session);
      return NextResponse.json({ received: true });
    } catch (error) {
      console.error("[worksets] Stripe confirmation failed", error);
      return NextResponse.json({ error: "Payment confirmation unavailable" }, { status: 500 });
    }
  }
  const orderId = session.metadata?.order_id;

  if (!orderId) {
    return NextResponse.json(
      { error: "No order_id in metadata" },
      { status: 400 },
    );
  }

  // Idempotent: only a pending_payment order transitions to paid, so webhook
  // replays can't regress an in_progress/delivered order. Emails (client
  // confirmation + operator notification) are sent inside markOrderPaid.
  const result = await markOrderPaid(orderId, {
    stripe_payment_intent: session.payment_intent as string,
  });

  if (result === "not_found") {
    console.error("[stripe/webhook] order not found:", orderId);
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ received: true });
}
