"use client";

import { type FC, useState } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/Badge";
import { formatDate, ORDER_STATUS_LABELS } from "@/lib/utils";
import { formatCents } from "@/lib/pricing";
import type { Order, OrderStatus } from "@/types";

interface Props {
  initialOrders: Order[];
}

const STATUSES: (OrderStatus | "all")[] = [
  "all",
  "paid",
  "in_progress",
  "quality_check",
  "delivered",
  "pending_payment",
  "cancelled",
];

export const OrdersTable: FC<Props> = ({ initialOrders }) => {
  const [filter, setFilter] = useState<OrderStatus | "all">("all");

  const orders =
    filter === "all"
      ? initialOrders
      : initialOrders.filter((o) => o.status === filter);

  return (
    <div>
      {/* Status filter */}
      <div className="flex gap-2 flex-wrap mb-6">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === s
                ? "bg-navy text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {s === "all" ? "All" : ORDER_STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      {orders.length === 0 ? (
        <p className="text-gray-400 text-center py-12">No orders found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left">
                <th className="pb-3 font-medium text-gray-500">Date</th>
                <th className="pb-3 font-medium text-gray-500">Client</th>
                <th className="pb-3 font-medium text-gray-500">Services</th>
                <th className="pb-3 font-medium text-gray-500">Amount</th>
                <th className="pb-3 font-medium text-gray-500">Status</th>
                <th className="pb-3 font-medium text-gray-500"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="py-3 text-gray-500 whitespace-nowrap">
                    {formatDate(order.created_at)}
                  </td>
                  <td className="py-3">
                    <p className="font-medium text-gray-900">
                      {order.client_name}
                    </p>
                    <p className="text-gray-400 text-xs">
                      {order.client_email}
                    </p>
                  </td>
                  <td className="py-3 text-gray-600">
                    {order.order_items?.length ?? 0} service(s)
                    {order.rush_delivery && (
                      <span className="ml-1 text-amber-500 font-medium">
                        · Rush
                      </span>
                    )}
                  </td>
                  <td className="py-3 font-semibold text-gray-900">
                    {formatCents(order.amount_cents)}
                  </td>
                  <td className="py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="text-teal text-xs font-medium hover:underline"
                    >
                      Manage →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
