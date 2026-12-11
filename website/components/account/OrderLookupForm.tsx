"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function OrderLookupForm() {
  const router = useRouter();
  const [orderId, setOrderId] = useState("");

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = orderId.trim();
    if (trimmed) router.push(`/orders/${trimmed}`);
  }

  return (
    <form onSubmit={handleSubmit} className="ep-proof-card p-5">
      <p className="text-sm font-semibold text-ep-navy">
        Track an order without signing in
      </p>
      <p className="mt-1 text-xs text-ep-muted">
        Paste the order ID from your confirmation email.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          placeholder="Order ID (UUID)"
          className="flex-1 rounded-lg border border-ep-border px-3.5 py-2.5 text-sm text-ep-navy focus:border-ep-blue focus:outline-none focus:ring-2 focus:ring-ep-blue/20"
        />
        <Button type="submit" className="shrink-0">
          <Search size={16} aria-hidden="true" />
          Track
        </Button>
      </div>
      <p className="mt-3 text-xs text-ep-muted">
        Guest orders work too — no account required.{" "}
        <Link
          href="/order"
          className="font-medium text-ep-blue hover:underline"
        >
          Place a new order
        </Link>
      </p>
    </form>
  );
}
