"use client";

import { Wallet, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { useOrderStore, type PaymentMethod } from "@/store/orderStore";

const OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  description: string;
  icon: typeof Wallet;
  available: boolean;
}> = [
  {
    id: "paypal",
    label: "PayPal",
    description: "Card or PayPal balance — buyer-protected checkout.",
    icon: Wallet,
    available: true,
  },
  {
    id: "upi",
    label: "UPI",
    description: "Instant India bank transfer.",
    icon: Smartphone,
    available: false,
  },
];

export function PaymentMethodSelector() {
  const paymentMethod = useOrderStore((state) => state.paymentMethod);
  const setField = useOrderStore((state) => state.setField);

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-ep-navy">Payment method</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = paymentMethod === option.id;
          return (
            <button
              key={option.id}
              type="button"
              disabled={!option.available}
              aria-pressed={selected}
              onClick={() =>
                option.available && setField("paymentMethod", option.id)
              }
              className={cn(
                "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors",
                option.available
                  ? selected
                    ? "border-ep-blue bg-ep-blue/5 cursor-pointer"
                    : "border-ep-border cursor-pointer hover:bg-ep-surface"
                  : "cursor-not-allowed border-ep-border opacity-60",
              )}
            >
              <Icon
                size={20}
                className="mt-0.5 shrink-0 text-ep-blue"
                aria-hidden="true"
              />
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-ep-navy">
                    {option.label}
                  </p>
                  {!option.available && (
                    <span className="rounded-full bg-ep-surface px-2 py-0.5 text-[10px] font-semibold tracking-wide text-ep-muted uppercase">
                      Coming soon
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-ep-muted">
                  {option.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
