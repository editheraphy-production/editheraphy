"use client";

import { type FC, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import type { OrderStatus } from "@/types";

interface Props {
  orderId: string;
  currentStatus: OrderStatus;
  deliveryAssets?: string[] | null;
}

const NEXT_STATUSES: Partial<Record<OrderStatus, OrderStatus>> = {
  pending_payment: "paid",
  paid: "in_progress",
  in_progress: "quality_check",
  quality_check: "delivered",
};

export const DeliverForm: FC<Props> = ({
  orderId,
  currentStatus,
  deliveryAssets,
}) => {
  const router = useRouter();
  const [deliveryLink, setDeliveryLink] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const nextStatus = NEXT_STATUSES[currentStatus];
  const assets = Array.isArray(deliveryAssets) ? deliveryAssets : [];

  const useAcceptedAssets = () => {
    if (assets.length > 0) {
      setDeliveryLink(assets[0] ?? "");
    }
  };

  const handleAdvance = async () => {
    if (!nextStatus) return;
    setLoading(true);
    setError("");

    if (nextStatus === "delivered") {
      if (!deliveryLink) {
        setError("Delivery link is required.");
        setLoading(false);
        return;
      }
      const res = await fetch(`/api/admin/orders/${orderId}/deliver`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deliveryLink, deliveryNotes }),
      });
      const json = await res.json();
      if (json.error) {
        setError(
          typeof json.error === "string" ? json.error : "Failed to deliver.",
        );
        setLoading(false);
        return;
      }
    } else {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (json.error) {
        setError(
          typeof json.error === "string" ? json.error : "Failed to update.",
        );
        setLoading(false);
        return;
      }
    }

    router.refresh();
    setLoading(false);
  };

  if (!nextStatus) {
    return (
      <p className="text-gray-400 text-sm">
        {currentStatus === "delivered"
          ? "Order has been delivered."
          : "No further actions available."}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {nextStatus === "delivered" && (
        <>
          {assets.length > 0 && (
            <div className="rounded-lg bg-teal/5 border border-teal/20 p-3 text-sm">
              <p className="text-gray-600 mb-2">
                {assets.length} accepted AI edit URL
                {assets.length === 1 ? "" : "s"} ready
              </p>
              <Button type="button" variant="ghost" onClick={useAcceptedAssets}>
                Use first accepted edit URL
              </Button>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Delivery link <span className="text-coral">*</span>
            </label>
            <input
              type="url"
              value={deliveryLink}
              onChange={(e) => setDeliveryLink(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes to client (optional)
            </label>
            <textarea
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              rows={3}
              placeholder="Any notes about the delivery..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>
        </>
      )}

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <Button onClick={handleAdvance} disabled={loading}>
        {loading ? "Saving…" : `Mark as ${nextStatus.replace("_", " ")}`}
      </Button>
    </div>
  );
};
