import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { MarketingShell } from "@/components/MarketingShell";
import { PageHero } from "@/components/layout/PageHero";
import { OrderStatusTimeline } from "@/components/orders/OrderStatusTimeline";
import { StatusBadge } from "@/components/ui/Badge";
import { createServiceClient } from "@/lib/supabase-server";
import { SERVICE_LABELS, formatCents } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { BUSINESS_WHATSAPP_URL } from "@/lib/business-contact";
import type { Order } from "@/types";

export const metadata: Metadata = { title: "Order Status" };
export const revalidate = 30;

export default async function OrderStatusPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let order: Order | null = null;
  try {
    const db = createServiceClient();
    const { data } = await db
      .from("edi_orders")
      .select("*, edi_order_items(*)")
      .eq("id", id)
      .single();
    order = data as Order;
  } catch {
    // DB not yet configured
  }

  if (!order) notFound();

  return (
    <MarketingShell contentClassName="min-h-screen bg-ep-mint pt-20 pb-24 md:pb-12">
      <PageHero
        eyebrow="Order tracking"
        title="Order status"
        description="Track progress and download deliverables when your edit is complete."
        backHref="/account"
        backLabel="Back to account"
      />

      <div className="mx-auto max-w-2xl px-4 pb-16 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <p className="font-mono text-xs text-ep-muted">{order.id}</p>
          <StatusBadge status={order.status} />
        </div>

        <OrderStatusTimeline status={order.status} className="mb-10" />

        <div className="rounded-2xl border border-ep-border bg-white p-5 shadow-ep-sm">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-ep-muted">Client</span>
              <span className="font-medium text-ep-navy">
                {order.client_name}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ep-muted">Placed</span>
              <span className="font-medium text-ep-navy">
                {formatDate(order.created_at)}
              </span>
            </div>
            {order.paid_at ? (
              <div className="flex justify-between gap-4">
                <span className="text-ep-muted">Paid</span>
                <span className="font-medium text-ep-navy">
                  {formatDate(order.paid_at)}
                </span>
              </div>
            ) : null}
            {order.delivered_at ? (
              <div className="flex justify-between gap-4">
                <span className="text-ep-muted">Delivered</span>
                <span className="font-medium text-ep-teal">
                  {formatDate(order.delivered_at)}
                </span>
              </div>
            ) : null}
            {order.rush_delivery ? (
              <div className="flex justify-between gap-4">
                <span className="text-ep-muted">Rush delivery</span>
                <span className="font-medium text-amber-600">Yes</span>
              </div>
            ) : null}
          </div>
        </div>

        {order.order_items && order.order_items.length > 0 ? (
          <div className="mt-6 overflow-hidden rounded-2xl border border-ep-border bg-white shadow-ep-sm">
            <table className="w-full text-sm">
              <thead className="border-b border-ep-border bg-ep-surface">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-ep-muted">
                    Service
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-ep-muted">
                    Qty
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-ep-muted">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ep-border">
                {order.order_items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 text-ep-navy">
                      {SERVICE_LABELS[item.service_type]}
                    </td>
                    <td className="px-4 py-3 text-right text-ep-muted">
                      {item.quantity}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-ep-navy">
                      {formatCents(item.subtotal_cents)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-ep-border">
                <tr>
                  <td colSpan={2} className="px-4 py-3 font-bold text-ep-navy">
                    Total paid
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-ep-coral">
                    {formatCents(order.amount_cents)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : null}

        {order.status === "delivered" &&
        (order.delivery_link || (order.delivery_assets?.length ?? 0) > 0) ? (
          <div className="mt-8 rounded-2xl border border-ep-teal/30 bg-ep-teal/5 p-6">
            <p className="text-center font-semibold text-ep-navy">
              Your edited files are ready
            </p>
            {order.delivery_notes ? (
              <p className="mt-2 text-center text-sm text-ep-muted">
                {order.delivery_notes}
              </p>
            ) : null}
            {order.delivery_link ? (
              <div className="mt-4 text-center">
                <a
                  href={order.delivery_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-ep-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-ep-ink/90"
                >
                  Download edited files
                  <ExternalLink className="h-4 w-4 opacity-80" aria-hidden />
                </a>
              </div>
            ) : null}
            {Array.isArray(order.delivery_assets) &&
            order.delivery_assets.length > 0 ? (
              <ul className="mt-4 space-y-2">
                {order.delivery_assets.map((url, i) => (
                  <li key={i}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-sm text-ep-teal hover:underline"
                    >
                      Edited image {i + 1}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <p className="mt-8 text-center text-sm text-ep-muted">
          Questions?{" "}
          <a
            href={BUSINESS_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ep-teal hover:underline"
          >
            WhatsApp us
          </a>{" "}
          with your order ID.
        </p>

        <div className="mt-6 text-center">
          <Link
            href="/order"
            className="text-sm font-semibold text-ep-coral hover:underline"
          >
            Place another order
          </Link>
        </div>
      </div>
    </MarketingShell>
  );
}
