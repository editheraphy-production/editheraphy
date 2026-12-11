import Stripe from "stripe";

// Server-only — never import in client components.
// Lazy to avoid build-time constructor failure when env var isn't set.
let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2025-02-24.acacia",
    });
  }
  return _stripe;
}
