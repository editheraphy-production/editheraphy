import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createServiceClient } from "@/lib/supabase-server";
import { StatusBadge } from "@/components/ui/Badge";
import { DeliverForm } from "@/components/admin/DeliverForm";
import { AiEditPanel } from "@/components/admin/AiEditPanel";
import { QueueBatchButton } from "@/components/admin/QueueBatchButton";
import { OrderStudioPanel } from "@/components/admin/OrderStudioPanel";
import { SERVICE_LABELS, formatCents } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import type { Order } from "@/types";

export const metadata: Metadata = { title: "Manage Order" };
export const revalidate = 0;

type StudioOrder = Order & {
  assigned_team_id: string | null;
  partner_client_id: string | null;
  team_delivery_link: string | null;
  team_notes: string | null;
  team_delivered_at: string | null;
};

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let order: StudioOrder | null = null;
  let teams: { id: string; name: string }[] = [];
  let clientCode: string | null = null;
  try {
    const db = createServiceClient();
    const [{ data }, { data: teamRows }] = await Promise.all([
      db
        .from("edi_orders")
        .select("*, edi_order_items(*)")
        .eq("id", id)
        .single(),
      db
        .from("edi_partner_teams")
        .select("id, display_name")
        .order("display_name", { ascending: true }),
    ]);
    order = data as StudioOrder;
    teams = (teamRows ?? []).map((t) => ({
      id: t.id as string,
      name: t.display_name as string,
    }));
    if (order?.partner_client_id) {
      const { data: client } = await db
        .from("edi_partner_clients")
        .select("code_name")
        .eq("id", order.partner_client_id)
        .maybeSingle();
      clientCode = client?.code_name ?? null;
    }
  } catch {
    // DB not yet configured
  }

  if (!order) notFound();

  return (
    <div className="max-w-3xl">
      <Link href="/admin" className="text-teal text-sm hover:underline">
        ← All Orders
      </Link>

      <div className="mt-6 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Order Detail</h1>
          <p className="text-gray-400 text-sm font-mono">{order.id}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {/* Client info */}
      <div className="mt-6 bg-white rounded-xl border border-gray-200 p-5 space-y-3 text-sm">
        <h2 className="font-semibold text-gray-700 mb-3">Client</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <p className="text-gray-400 text-xs">Name</p>
            <p className="font-medium">{order.client_name}</p>
          </div>
          <div>
            <p className="text-gray-400 text-xs">Email</p>
            <p className="font-medium">{order.client_email}</p>
          </div>
          <div>
            <p className="text-gray-400 text-xs">Placed</p>
            <p className="font-medium">{formatDate(order.created_at)}</p>
          </div>
          {order.rush_delivery && (
            <div>
              <p className="text-gray-400 text-xs">Rush delivery</p>
              <p className="font-medium text-amber-600">Yes ⚡</p>
            </div>
          )}
        </div>
        <div className="pt-2 border-t border-gray-100">
          <p className="text-gray-400 text-xs mb-1">File link</p>
          <a
            href={order.file_link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal hover:underline break-all text-sm"
          >
            {order.file_link}
          </a>
        </div>
        {order.special_notes && (
          <div className="pt-2 border-t border-gray-100">
            <p className="text-gray-400 text-xs mb-1">Client notes</p>
            <p className="text-gray-700">{order.special_notes}</p>
          </div>
        )}
      </div>

      {/* Line items */}
      {order.order_items && order.order_items.length > 0 && (
        <div className="mt-4 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">
                  Service
                </th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">
                  Qty
                </th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">
                  Unit
                </th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {order.order_items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    {SERVICE_LABELS[item.service_type]}
                  </td>
                  <td className="px-4 py-3 text-right">{item.quantity}</td>
                  <td className="px-4 py-3 text-right text-gray-500">
                    {formatCents(item.unit_price_cents)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {formatCents(item.subtotal_cents)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-gray-200">
              <tr>
                <td colSpan={3} className="px-4 py-3 font-bold text-gray-900">
                  Total
                </td>
                <td className="px-4 py-3 text-right font-bold text-coral">
                  {formatCents(order.amount_cents)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <OrderStudioPanel
        orderId={order.id}
        assignedTeamId={order.assigned_team_id}
        clientCode={clientCode}
        teamDeliveryLink={order.team_delivery_link}
        teamNotes={order.team_notes}
        teamDeliveredAt={order.team_delivered_at}
        teams={teams}
      />

      {/* AI photo editor */}
      <div className="mt-6">
        <AiEditPanel orderId={order.id} />
        <QueueBatchButton orderId={order.id} />
      </div>

      {/* Actions */}
      <div className="mt-6 bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-4">Actions</h2>
        <DeliverForm
          orderId={order.id}
          currentStatus={order.status}
          deliveryAssets={
            Array.isArray(order.delivery_assets)
              ? (order.delivery_assets as string[])
              : null
          }
        />
      </div>

      {order.delivery_link && (
        <div className="mt-4 bg-teal/5 border border-teal/20 rounded-xl p-4 text-sm">
          <p className="text-gray-500 text-xs mb-1">Delivered link</p>
          <a
            href={order.delivery_link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal hover:underline break-all"
          >
            {order.delivery_link}
          </a>
        </div>
      )}
    </div>
  );
}
