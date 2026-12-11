import "server-only";
import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase-server";
import { SITE_URL } from "@/lib/site-url";
import { notifyWorkset, updateWorkset, worksetActivity, WorksetError, type Workset } from "./server";

type Db = ReturnType<typeof createServiceClient>;

export function matchesWorksetPayment(row: Workset, session: Stripe.Checkout.Session): boolean {
  return row.billing_mode === "preview" && row.status === "preview_ready" &&
    Boolean(row.checkout_key) && row.stripe_session_id === session.id &&
    session.metadata?.workset_id === row.id && session.metadata.workset_attempt === row.checkout_key &&
    session.mode === "payment" && session.status === "complete" && session.payment_status === "paid" &&
    session.currency === "usd" && row.total_cents === session.amount_total &&
    row.owner_id === session.client_reference_id && typeof session.payment_intent === "string" &&
    (row.payment_status === "unpaid" || row.stripe_payment_id === session.payment_intent);
}

export async function confirmWorksetPayment(session: Stripe.Checkout.Session) {
  const id = session.metadata?.workset_id;
  if (!id || session.mode !== "payment" || session.status !== "complete" ||
      session.payment_status !== "paid" || session.currency !== "usd" ||
      typeof session.payment_intent !== "string") return false;

  const db = createServiceClient();
  // A webhook may race the payment return or an activity update. Retry on version conflicts.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await db.from("edi_worksets").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    const row = data as Workset | null;
    if (!row || !matchesWorksetPayment(row, session)) return false;
    if (row.payment_status === "paid") return row.stripe_payment_id === session.payment_intent;
    try {
      const paid = await updateWorkset(db, row, {
        payment_status: "paid", stripe_payment_id: session.payment_intent, paid_at: new Date().toISOString(),
      }, worksetActivity("system", "Payment confirmed"));
      await notifyWorkset(db, paid, "photographer", "Your finished edits are ready to download", "paid");
      return true;
    } catch (err) {
      if (!(err instanceof WorksetError) || err.status !== 409) throw err;
    }
  }
  throw new WorksetError(409, "Payment confirmation is being updated. Try again.");
}

async function readCheckout(row: Workset) {
  return row.stripe_session_id ? getStripe().checkout.sessions.retrieve(row.stripe_session_id) : null;
}

export async function startWorksetCheckout(db: Db, row: Workset) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    throw new WorksetError(503, "Online payment is not configured for worksets.");
  }
  if (row.billing_mode !== "preview" || row.status !== "preview_ready" || row.payment_status !== "unpaid") {
    throw new WorksetError(409, "This workset is not waiting for payment.");
  }

  const previous = await readCheckout(row);
  if (previous?.status === "complete") {
    if (await confirmWorksetPayment(previous)) return { paid: true };
    throw new WorksetError(409, "Payment is processing. Refresh to check its status.");
  }
  if (previous?.status === "open" && previous.url) return { url: previous.url };
  if (previous && previous.status !== "expired") {
    throw new WorksetError(409, "Checkout is unavailable. Refresh before retrying.");
  }

  const pending = !row.checkout_key || previous?.status === "expired"
    ? await updateWorkset(db, row, { checkout_key: randomUUID(), stripe_session_id: null })
    : row;
  const checkoutKey = pending.checkout_key!;
  const url = `${SITE_URL}/worksets?id=${row.id}`;
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    client_reference_id: row.owner_id,
    customer_email: row.contact_email,
    metadata: { workset_id: row.id, workset_attempt: checkoutKey },
    line_items: [{ quantity: 1, price_data: {
      currency: "usd", unit_amount: row.total_cents,
      product_data: { name: `Editheraphy workset · ${row.title}` },
    } }],
    success_url: `${url}&payment=return`,
    cancel_url: url,
  }, { idempotencyKey: `editheraphy-workset-${checkoutKey}` });

  // Other activity can change the version during the provider call.
  // Binding is guarded on the attempt key, and does not replace another attempt.
  const { data, error } = await db.from("edi_worksets").update({ stripe_session_id: session.id })
    .eq("id", row.id).eq("checkout_key", checkoutKey).is("stripe_session_id", null)
    .select("id").maybeSingle();
  if (error) throw error;
  if (!data) {
    const current = await db.from("edi_worksets").select("stripe_session_id").eq("id", row.id).single();
    if (current.error) throw current.error;
    if (current.data.stripe_session_id !== session.id) throw new WorksetError(409, "Checkout changed. Refresh and try again.");
  }
  if (!session.url) throw new WorksetError(409, "Checkout is unavailable. Refresh and try again.");
  return { url: session.url };
}

export async function reconcileWorksetPayment(row: Workset) {
  if (row.payment_status !== "unpaid" || !row.stripe_session_id) return false;
  const session = await readCheckout(row);
  return session ? confirmWorksetPayment(session) : false;
}

export async function closeWorksetCheckout(row: Workset) {
  if (!row.checkout_key) return;
  const session = await readCheckout(row);
  if (!session) throw new WorksetError(409, "Checkout is being prepared. Refresh and try again.");
  if (session.status === "expired") return;
  if (session.status !== "open") throw new WorksetError(409, "This checkout has already been completed.");
  try {
    await getStripe().checkout.sessions.expire(session.id);
  } catch {
    throw new WorksetError(409, "Checkout changed. Refresh to check whether payment completed.");
  }
}
