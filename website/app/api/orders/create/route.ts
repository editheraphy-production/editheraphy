import { NextResponse } from "next/server";
import { CreateOrderSchema } from "@/lib/validations/order";
import { createServiceClient } from "@/lib/supabase-server";
import { getStripe } from "@/lib/stripe";
import { createPayPalCheckoutOrder, isPayPalConfigured } from "@/lib/paypal";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";
import { manualOrderReceivedHtml } from "@/lib/email/manual-order";
import { notifyOperatorOrderEvent } from "@/lib/email/operator-notify";
import { resolveOrderStudio } from "@/lib/studio-orders";
import {
  SERVICE_PRICES_CENTS,
  SERVICE_LABELS,
  RUSH_MULTIPLIER,
} from "@/lib/pricing";

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = CreateOrderSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const {
    clientEmail,
    clientName,
    fileLink,
    specialNotes,
    items,
    rushDelivery,
    eveningWindow,
    paymentMethod,
  } = parsed.data;

  // UPI isn't wired up yet (Razorpay integration is future work) — the order
  // form disables this option in the UI, but reject it here too rather than
  // silently falling through to PayPal for a method the client didn't pick.
  if (paymentMethod === "upi") {
    return NextResponse.json(
      {
        data: null,
        error: "UPI payments are coming soon. Please pay via PayPal for now.",
      },
      { status: 400 },
    );
  }

  const subtotalCents = items.reduce(
    (sum, item) => sum + SERVICE_PRICES_CENTS[item.serviceType] * item.quantity,
    0,
  );
  const rushSurchargeCents = rushDelivery
    ? Math.round(subtotalCents * (RUSH_MULTIPLIER - 1))
    : 0;
  const amountCents = subtotalCents + rushSurchargeCents;

  if (amountCents > 1_000_000) {
    return NextResponse.json(
      { data: null, error: "Order total exceeds maximum allowed amount." },
      { status: 400 },
    );
  }

  const db = createServiceClient();

  // Matched photographers' orders route straight to their studio. Best-effort:
  // a lookup failure just leaves the order for the operator to assign.
  const studio = await resolveOrderStudio(db, clientEmail).catch((err) => {
    console.error("[orders/create] studio lookup failed:", err);
    return null;
  });

  const { data: order, error: orderErr } = await db
    .from("edi_orders")
    .insert({
      assigned_team_id: studio?.teamId ?? null,
      partner_client_id: studio?.clientId ?? null,
      client_email: clientEmail,
      client_name: clientName,
      file_link: fileLink,
      special_notes: specialNotes ?? null,
      rush_delivery: rushDelivery,
      evening_window: eveningWindow,
      subtotal_cents: subtotalCents,
      rush_surcharge_cents: rushSurchargeCents,
      amount_cents: amountCents,
      currency: "usd",
      status: "pending_payment",
    })
    .select()
    .single();

  if (orderErr || !order) {
    return NextResponse.json(
      { data: null, error: "Failed to create order" },
      { status: 500 },
    );
  }

  const { error: itemsErr } = await db.from("edi_order_items").insert(
    items.map((item) => ({
      order_id: order.id,
      service_type: item.serviceType,
      quantity: item.quantity,
      unit_price_cents: SERVICE_PRICES_CENTS[item.serviceType],
    })),
  );

  if (itemsErr) {
    await db.from("edi_orders").delete().eq("id", order.id);
    return NextResponse.json(
      { data: null, error: "Failed to create order items" },
      { status: 500 },
    );
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  // PayPal Checkout — primary payment path for US/EU clients
  if (isPayPalConfigured()) {
    try {
      const lineItems = items.map((item) => ({
        name: SERVICE_LABELS[item.serviceType],
        quantity: String(item.quantity),
        unitAmountCents: SERVICE_PRICES_CENTS[item.serviceType],
      }));
      if (rushDelivery) {
        lineItems.push({
          name: "Rush Delivery",
          quantity: "1",
          unitAmountCents: rushSurchargeCents,
        });
      }

      const { paypalOrderId, approvalUrl } = await createPayPalCheckoutOrder({
        orderId: order.id,
        amountCents,
        lineItems,
        returnUrl: `${siteUrl}/order/success?orderId=${order.id}&provider=paypal`,
        cancelUrl: `${siteUrl}/order?cancelled=true`,
      });

      await db
        .from("edi_orders")
        .update({ paypal_order_id: paypalOrderId })
        .eq("id", order.id);

      return NextResponse.json({
        data: { checkoutUrl: approvalUrl, orderId: order.id },
        error: null,
      });
    } catch (err) {
      console.error("[orders/create] PayPal checkout failed", err);
      await db.from("edi_orders").delete().eq("id", order.id);
      return NextResponse.json(
        { data: null, error: "Payment setup failed. Please try again." },
        { status: 500 },
      );
    }
  }

  // Stripe fallback (legacy)
  if (process.env.STRIPE_SECRET_KEY) {
    const lineItems = items.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: SERVICE_LABELS[item.serviceType],
          description: `Quantity: ${item.quantity}`,
        },
        unit_amount: SERVICE_PRICES_CENTS[item.serviceType],
      },
      quantity: item.quantity,
    }));

    if (rushDelivery) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: "Rush Delivery (6–8 hr)",
            description: "Same-day priority processing",
          },
          unit_amount: rushSurchargeCents,
        },
        quantity: 1,
      });
    }

    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      customer_email: clientEmail,
      metadata: { order_id: order.id },
      success_url: `${siteUrl}/order/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/order?cancelled=true`,
      expires_at: Math.floor(Date.now() / 1000) + 1800,
    });

    await db
      .from("edi_orders")
      .update({ stripe_session_id: session.id })
      .eq("id", order.id);

    return NextResponse.json({
      data: { checkoutUrl: session.url },
      error: null,
    });
  }

  // Manual fallback — record order, email client + alert the operator
  if (process.env.RESEND_API_KEY) {
    const emailItems = items.map((item) => ({
      label: SERVICE_LABELS[item.serviceType],
      quantity: item.quantity,
      subtotalCents: SERVICE_PRICES_CENTS[item.serviceType] * item.quantity,
    }));
    await sendEmail({
      from: FROM_EMAIL,
      to: clientEmail,
      subject: "Order Received — Editheraphy",
      html: manualOrderReceivedHtml(order, emailItems),
    }).catch((err) => console.error("Failed to send manual order email:", err));

    const orderWithItems = {
      ...order,
      order_items: items.map((item) => ({
        id: "",
        order_id: order.id,
        service_type: item.serviceType,
        quantity: item.quantity,
        unit_price_cents: SERVICE_PRICES_CENTS[item.serviceType],
        subtotal_cents: SERVICE_PRICES_CENTS[item.serviceType] * item.quantity,
      })),
    };
    await notifyOperatorOrderEvent(orderWithItems, "manual_order").catch(
      (err) => console.error("Failed to notify operator of manual order:", err),
    );
  }

  return NextResponse.json({
    data: { checkoutUrl: null, manual: true, orderId: order.id },
    error: null,
  });
}
