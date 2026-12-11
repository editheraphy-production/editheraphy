"use client";

import { type FC } from "react";
import { Clock, ShieldCheck } from "lucide-react";
import { useOrderStore } from "@/store/orderStore";
import {
  SERVICE_LABELS,
  SERVICE_PRICES_CENTS,
  formatCents,
  calculateOrderTotal,
} from "@/lib/pricing";
import {
  OvernightTimeline,
  OrderTrustBadges,
} from "@/components/order/OrderTrust";

export const OrderSummary: FC = () => {
  const { items, rushDelivery } = useOrderStore();

  if (items.length === 0) {
    return (
      <div className="ep-proof-card p-6 text-center">
        <p className="text-sm text-ep-muted">
          Select services to see your total.
        </p>
        <div className="mt-4">
          <OrderTrustBadges />
        </div>
      </div>
    );
  }

  const { subtotalCents, rushSurchargeCents, totalCents } = calculateOrderTotal(
    items,
    rushDelivery,
  );

  return (
    <div className="ep-proof-card overflow-hidden">
      <div className="border-b border-ep-border bg-ep-surface px-4 py-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-ep-navy">
          <ShieldCheck size={16} className="text-ep-teal" aria-hidden="true" />
          Order Summary
        </p>
      </div>
      <div className="space-y-2 p-4">
        {items.map((item) => (
          <div key={item.serviceType} className="flex justify-between text-sm">
            <span className="text-ep-muted">
              {SERVICE_LABELS[item.serviceType]} × {item.quantity}
            </span>
            <span className="font-medium text-ep-navy">
              {formatCents(
                SERVICE_PRICES_CENTS[item.serviceType] * item.quantity,
              )}
            </span>
          </div>
        ))}

        {rushDelivery && (
          <div className="flex justify-between text-sm text-ep-amber">
            <span className="flex items-center gap-1">
              <Clock size={14} aria-hidden="true" />
              Rush delivery (+50%)
            </span>
            <span className="font-medium">
              {formatCents(rushSurchargeCents)}
            </span>
          </div>
        )}

        <div className="flex justify-between border-t border-ep-border pt-3">
          <span className="font-bold text-ep-navy">Total</span>
          <span className="text-lg font-bold text-ep-blue">
            {formatCents(totalCents)}
          </span>
        </div>
      </div>
      <div className="border-t border-ep-border p-4">
        <OvernightTimeline />
      </div>
    </div>
  );
};
