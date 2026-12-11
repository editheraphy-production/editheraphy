import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle, Clock, AlertTriangle, ArrowRight } from "lucide-react";
import { MarketingShell } from "@/components/MarketingShell";
import { capturePayPalReturn } from "@/lib/payments";

export const metadata: Metadata = { title: "Order Confirmed" };

const NEXT_STEPS = [
  "We download your files from the link you shared.",
  "Our editors work overnight (IST) on your listing.",
  "You receive an email with your MLS-ready download link.",
] as const;

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    manual?: string;
    orderId?: string;
    provider?: string;
    token?: string;
  }>;
}) {
  const { manual, orderId, provider, token } = await searchParams;
  const isManual = manual === "true";

  // PayPal redirects back with ?token=<paypalOrderId> after buyer approval.
  // Capture server-side right here — this is the primary capture path, so
  // payment completes even when the PayPal webhook isn't configured.
  let captureFailed = false;
  if (provider === "paypal" && orderId && token) {
    const result = await capturePayPalReturn(orderId, token);
    captureFailed = result === "failed";
  }

  const heading = captureFailed
    ? "Payment Not Confirmed Yet"
    : isManual
      ? "Order Received!"
      : "Order Confirmed!";

  const subcopy = captureFailed
    ? "Your order is recorded, but we couldn't confirm the payment automatically. Our team has been alerted and will email you shortly — no action needed unless you don't hear from us."
    : isManual
      ? "We've recorded your order. Our team will email you shortly to confirm payment."
      : "A confirmation email is on its way with your order details and tracking link.";

  return (
    <MarketingShell contentClassName="min-h-screen bg-ep-mint pt-20 pb-24 md:pb-12">
      <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <div className="ep-proof-card p-8 text-center sm:p-10">
          <div
            className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full ${captureFailed ? "bg-ep-amber/10" : "bg-ep-teal/10"}`}
          >
            {captureFailed ? (
              <AlertTriangle
                className="h-8 w-8 text-ep-amber"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle
                className="h-8 w-8 text-ep-teal"
                aria-hidden="true"
              />
            )}
          </div>
          <h1 className="text-2xl font-bold text-ep-navy sm:text-3xl">
            {heading}
          </h1>
          <p className="mt-3 text-ep-muted">{subcopy}</p>

          {!captureFailed && (
            <div className="mt-6 rounded-xl bg-ep-surface p-4 text-left">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-ep-navy">
                <Clock size={16} className="text-ep-blue" aria-hidden="true" />
                What happens next
              </p>
              <ol className="space-y-2">
                {NEXT_STEPS.map((step, i) => (
                  <li key={step} className="flex gap-2 text-sm text-ep-muted">
                    <span className="font-bold text-ep-teal">{i + 1}.</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3">
            {orderId && (
              <Link
                href={`/orders/${orderId}`}
                className="btn-primary flex cursor-pointer items-center justify-center gap-2"
              >
                Track order status
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
            <Link
              href="/order"
              className="btn-outline flex cursor-pointer items-center justify-center"
            >
              Place another order
            </Link>
            <Link
              href="/"
              className="text-sm font-medium text-ep-muted transition-colors hover:text-ep-blue"
            >
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </MarketingShell>
  );
}
