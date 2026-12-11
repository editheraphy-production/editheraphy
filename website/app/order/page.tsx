"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useOrderStore } from "@/store/orderStore";
import { ServiceSelector } from "@/components/order/ServiceSelector";
import { ShootPresets } from "@/components/order/ShootPresets";
import { DriveLinkHelper } from "@/components/order/DriveLinkHelper";
import { OrderSummary } from "@/components/order/OrderSummary";
import { OrderTrustBadges } from "@/components/order/OrderTrust";
import { PaymentMethodSelector } from "@/components/order/PaymentMethodSelector";
import { StepIndicator } from "@/components/ui/StepIndicator";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { calculateOrderTotal, formatCents } from "@/lib/pricing";
import { fadeUpTransition, fadeUpVariants } from "@/lib/motion";

const PAYMENTS_LIVE = Boolean(
  process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID ||
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
);

const inputClass =
  "w-full rounded-lg border border-ep-border px-3.5 py-2.5 text-sm text-ep-navy transition-colors duration-200 focus:border-ep-blue focus:outline-none focus:ring-2 focus:ring-ep-blue/20";

export default function OrderPage() {
  const router = useRouter();
  const store = useOrderStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { totalCents } = calculateOrderTotal(store.items, store.rushDelivery);

  const canProceedStep1 = store.items.length > 0;
  const canProceedStep2 =
    store.clientEmail.trim() &&
    store.clientName.trim() &&
    store.fileLink.trim();

  const handleCheckout = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientEmail: store.clientEmail,
          clientName: store.clientName,
          fileLink: store.fileLink,
          specialNotes: store.specialNotes || undefined,
          items: store.items.map((i) => ({
            serviceType: i.serviceType,
            quantity: i.quantity,
          })),
          rushDelivery: store.rushDelivery,
          eveningWindow: store.eveningWindow,
          paymentMethod: store.paymentMethod,
        }),
      });
      const json = await res.json();
      if (json.error) {
        setError("Failed to create order. Please try again.");
        return;
      }
      if (json.data?.manual) {
        store.reset();
        router.push(`/order/success?manual=true&orderId=${json.data.orderId}`);
        return;
      }
      if (!json.data?.checkoutUrl) {
        setError("Failed to create order. Please try again.");
        return;
      }
      store.reset();
      const url = json.data.checkoutUrl as string;
      if (url.startsWith("http")) {
        window.location.href = url;
      } else {
        router.push(url);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        href="/"
        className="cursor-pointer text-sm text-ep-teal transition-colors hover:text-ep-blue"
      >
        ← Back to home
      </Link>

      <div className="mt-6">
        <SectionHeader
          align="left"
          eyebrow="Order"
          title="Place an Order"
          description={
            PAYMENTS_LIVE
              ? "Pick your services, share your file link, and pay securely. Evening uploads are typically ready by morning."
              : "Pick your services and share your file link. We'll email you to confirm payment."
          }
        />
        <div className="mt-4">
          <OrderTrustBadges />
        </div>
      </div>

      <StepIndicator
        currentStep={store.step}
        canReachStep={(step) =>
          step === 1 || (step === 2 && canProceedStep1) || step <= store.step
        }
        onStepClick={(step) => {
          if (step === 1) store.setStep(1);
          else if (step === 2 && canProceedStep1) store.setStep(2);
          else if (step === 3 && canProceedStep2) store.setStep(3);
        }}
      />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            {store.step === 1 && (
              <motion.div
                key="step-1"
                initial="hidden"
                animate="visible"
                exit="hidden"
                variants={fadeUpVariants}
                transition={fadeUpTransition}
              >
                <ShootPresets />
                <ServiceSelector />
                <div className="mt-6 flex justify-end">
                  <Button
                    disabled={!canProceedStep1}
                    onClick={() => store.setStep(2)}
                  >
                    Continue to file link
                  </Button>
                </div>
              </motion.div>
            )}

            {store.step === 2 && (
              <motion.div
                key="step-2"
                initial="hidden"
                animate="visible"
                exit="hidden"
                variants={fadeUpVariants}
                transition={fadeUpTransition}
                className="space-y-5"
              >
                <DriveLinkHelper />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-ep-navy">
                      Full name <span className="text-coral">*</span>
                    </label>
                    <input
                      type="text"
                      value={store.clientName}
                      onChange={(e) =>
                        store.setField("clientName", e.target.value)
                      }
                      placeholder="Jane Smith"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-ep-navy">
                      Email <span className="text-coral">*</span>
                    </label>
                    <input
                      type="email"
                      value={store.clientEmail}
                      onChange={(e) =>
                        store.setField("clientEmail", e.target.value)
                      }
                      placeholder="jane@example.com"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ep-navy">
                    Google Drive / Dropbox link{" "}
                    <span className="text-coral">*</span>
                  </label>
                  <input
                    type="url"
                    value={store.fileLink}
                    onChange={(e) => store.setField("fileLink", e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ep-navy">
                    Special notes (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={store.specialNotes}
                    onChange={(e) =>
                      store.setField("specialNotes", e.target.value)
                    }
                    placeholder="Style preferences, reference links, MLS requirements…"
                    className={inputClass}
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ep-border p-4 transition-colors hover:bg-ep-surface">
                  <input
                    type="checkbox"
                    checked={store.eveningWindow}
                    onChange={(e) =>
                      store.setField("eveningWindow", e.target.checked)
                    }
                    className="mt-1 h-4 w-4 accent-ep-teal"
                  />
                  <div>
                    <p className="text-sm font-medium text-ep-navy">
                      Evening upload — deliver by morning (6–7 hrs)
                    </p>
                    <p className="mt-0.5 text-xs text-ep-muted">
                      Best for US photographers uploading before bed.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ep-border p-4 transition-colors hover:bg-ep-surface">
                  <input
                    type="checkbox"
                    checked={store.rushDelivery}
                    onChange={(e) =>
                      store.setField("rushDelivery", e.target.checked)
                    }
                    className="mt-1 h-4 w-4 accent-ep-amber"
                  />
                  <div>
                    <p className="text-sm font-medium text-ep-navy">
                      Rush delivery — 6–8 hours{" "}
                      <span className="text-ep-amber">(+50%)</span>
                    </p>
                    <p className="mt-0.5 text-xs text-ep-muted">
                      Your order jumps to the front of the queue.
                    </p>
                  </div>
                </label>

                <div className="flex justify-between gap-3 pt-2">
                  <Button variant="ghost" onClick={() => store.setStep(1)}>
                    Back
                  </Button>
                  <Button
                    disabled={!canProceedStep2}
                    onClick={() => store.setStep(3)}
                  >
                    Review order
                  </Button>
                </div>
              </motion.div>
            )}

            {store.step === 3 && (
              <motion.div
                key="step-3"
                initial="hidden"
                animate="visible"
                exit="hidden"
                variants={fadeUpVariants}
                transition={fadeUpTransition}
                className="space-y-6"
              >
                <div className="ep-proof-card space-y-2 p-5 text-sm">
                  <p>
                    <span className="text-ep-muted">Name:</span>{" "}
                    <span className="font-medium text-ep-navy">
                      {store.clientName}
                    </span>
                  </p>
                  <p>
                    <span className="text-ep-muted">Email:</span>{" "}
                    <span className="font-medium text-ep-navy">
                      {store.clientEmail}
                    </span>
                  </p>
                  <p>
                    <span className="text-ep-muted">File link:</span>{" "}
                    <a
                      href={store.fileLink}
                      className="break-all text-ep-teal hover:underline"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {store.fileLink}
                    </a>
                  </p>
                  {store.specialNotes && (
                    <p>
                      <span className="text-ep-muted">Notes:</span>{" "}
                      {store.specialNotes}
                    </p>
                  )}
                  {store.eveningWindow && (
                    <p className="font-medium text-ep-teal">
                      Evening window — morning delivery target
                    </p>
                  )}
                  {store.rushDelivery && (
                    <p className="font-medium text-ep-amber">
                      Rush delivery selected
                    </p>
                  )}
                </div>

                <PaymentMethodSelector />

                {error && (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                    {error}
                  </p>
                )}

                <div className="flex justify-between gap-3">
                  <Button variant="ghost" onClick={() => store.setStep(2)}>
                    Back
                  </Button>
                  <Button size="lg" onClick={handleCheckout} disabled={loading}>
                    {loading
                      ? PAYMENTS_LIVE
                        ? "Redirecting…"
                        : "Submitting…"
                      : PAYMENTS_LIVE
                        ? `Pay ${formatCents(totalCents)}`
                        : `Submit order — ${formatCents(totalCents)} due`}
                  </Button>
                </div>
                <p className="text-center text-xs text-ep-muted">
                  {PAYMENTS_LIVE
                    ? "Secure checkout via PayPal."
                    : "We'll email you within a few hours to confirm payment — no charge yet."}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-24">
            <OrderSummary />
          </div>
        </div>
      </div>
    </div>
  );
}
