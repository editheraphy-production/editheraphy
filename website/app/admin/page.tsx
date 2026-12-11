import type { Metadata } from "next";
import { createServiceClient } from "@/lib/supabase-server";
import { OrdersTable } from "@/components/admin/OrdersTable";
import type { Order } from "@/types";

export const metadata: Metadata = { title: "Admin — Orders" };
export const revalidate = 0;

export default async function AdminPage() {
  let orders: Order[] = [];
  try {
    const db = createServiceClient();
    const { data } = await db
      .from("edi_orders")
      .select("*, edi_order_items(*)")
      .order("created_at", { ascending: false })
      .limit(100);
    orders = (data as Order[]) ?? [];
  } catch {
    // DB not yet configured
  }

  const paid = orders.filter((o) => o.status === "paid").length;
  const inProgress = orders.filter((o) => o.status === "in_progress").length;
  const qc = orders.filter((o) => o.status === "quality_check").length;
  const eveningDue = orders.filter(
    (o) =>
      o.evening_window && (o.status === "paid" || o.status === "in_progress"),
  ).length;
  const totalRevenueCents = orders
    .filter((o) => o.status !== "pending_payment" && o.status !== "cancelled")
    .reduce((sum, o) => sum + o.amount_cents, 0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Orders</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        {[
          { label: "Awaiting start", value: paid, color: "text-teal" },
          { label: "In progress", value: inProgress, color: "text-coral" },
          { label: "Quality check", value: qc, color: "text-amber" },
          {
            label: "Evening window",
            value: eveningDue,
            color: "text-navy",
          },
          {
            label: "Total revenue",
            value: `$${(totalRevenueCents / 100).toFixed(0)}`,
            color: "text-teal",
          },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-gray-200 p-4"
          >
            <p className="text-gray-500 text-xs font-medium mb-1">{label}</p>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <OrdersTable initialOrders={orders} />
      </div>
    </div>
  );
}
