"use client";

import { ClipboardList } from "lucide-react";
import { useOrderStore } from "@/store/orderStore";
import { SERVICE_LABELS, SERVICE_PRICES_CENTS, formatCents, calculateOrderTotal } from "@/lib/pricing";

export function OrderSummary() {
  const { items, rushDelivery } = useOrderStore();
  const { subtotalCents, rushSurchargeCents, totalCents } = calculateOrderTotal(items, rushDelivery);

  return (
    <section aria-labelledby="order-summary-heading" className="overflow-hidden rounded-2xl border border-ep-border bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-ep-border bg-ep-blue-50/60 px-5 py-4">
        <ClipboardList size={19} className="text-ep-blue" aria-hidden="true" />
        <h2 id="order-summary-heading" className="font-bold text-ep-navy">Order summary</h2>
      </div>
      <div className="space-y-4 px-5 py-4">
        {items.length ? (
          <ul className="space-y-3">
            {items.map(({ serviceType, quantity }) => (
              <li key={serviceType} className="flex justify-between gap-3 text-sm">
                <span className="min-w-0 text-ep-muted">{SERVICE_LABELS[serviceType]} × {quantity}</span>
                <span className="shrink-0 font-semibold tabular-nums text-ep-navy">
                  {formatCents(SERVICE_PRICES_CENTS[serviceType] * quantity)}
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-ep-muted">Add a service to see your estimate.</p>}
        {rushSurchargeCents > 0 && (
          <dl className="space-y-2 border-t border-ep-border pt-3 text-sm text-ep-muted">
            <div className="flex justify-between gap-3"><dt>Subtotal</dt><dd>{formatCents(subtotalCents)}</dd></div>
            <div className="flex justify-between gap-3"><dt>Rush surcharge</dt><dd>{formatCents(rushSurchargeCents)}</dd></div>
          </dl>
        )}
        <div className="flex items-baseline justify-between gap-3 border-t border-ep-border pt-3">
          <span className="text-sm font-semibold text-ep-navy">Total <span className="font-normal text-ep-muted">USD</span></span>
          <output aria-label="Order total" className="text-2xl font-bold tabular-nums text-ep-navy">{formatCents(totalCents)}</output>
        </div>
      </div>
    </section>
  );
}
