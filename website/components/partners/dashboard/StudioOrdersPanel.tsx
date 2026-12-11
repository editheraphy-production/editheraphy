"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2, Zap, Moon } from "lucide-react";
import { safeHref } from "@/lib/safe-url";
import { SERVICE_LABELS } from "@/lib/pricing";
import type { ServiceType } from "@/types";

interface StudioOrder {
  id: string;
  ref: string;
  createdAt: string;
  status: "paid" | "in_progress" | "quality_check" | "delivered";
  clientCode: string;
  fileLink: string;
  notes: string | null;
  rush: boolean;
  eveningWindow: boolean;
  teamDeliveryLink: string | null;
  items: { serviceType: string; quantity: number }[];
}

const STATUS_LABEL: Record<StudioOrder["status"], string> = {
  paid: "New — ready to start",
  in_progress: "In progress",
  quality_check: "With Editheraphy QC",
  delivered: "Delivered",
};

async function postAction(id: string, payload: Record<string, unknown>) {
  const res = await fetch(`/api/partners/orders/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Action failed");
}

function OrderCard({ order }: { order: StudioOrder }) {
  const qc = useQueryClient();
  const [link, setLink] = useState(order.teamDeliveryLink ?? "");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const files = safeHref(order.fileLink);

  const act = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      postAction(order.id, payload),
    onSuccess: () => {
      setError("");
      qc.invalidateQueries({ queryKey: ["studio-orders"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const open = order.status !== "delivered";

  return (
    <li className="rounded-xl border border-ep-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-ep-navy">
          <span className="font-mono">{order.ref}</span> · client{" "}
          <span className="font-mono">{order.clientCode}</span>
        </p>
        <div className="flex items-center gap-2">
          {order.rush && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
              <Zap size={12} aria-hidden /> Rush
            </span>
          )}
          {order.eveningWindow && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ep-blue/10 px-2 py-0.5 text-xs font-semibold text-ep-blue">
              <Moon size={12} aria-hidden /> By US morning
            </span>
          )}
          <span className="rounded-full bg-ep-surface px-2.5 py-1 text-xs font-semibold text-ep-navy">
            {STATUS_LABEL[order.status]}
          </span>
        </div>
      </div>
      <p className="mt-2 text-sm text-ep-navy">
        {order.items
          .map(
            (i) =>
              `${i.quantity} × ${SERVICE_LABELS[i.serviceType as ServiceType] ?? i.serviceType}`,
          )
          .join(" · ")}
      </p>
      {order.notes && (
        <p className="mt-1 whitespace-pre-wrap text-sm text-ep-muted">
          {order.notes}
        </p>
      )}
      {files && (
        <a
          href={files}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-sm text-ep-blue hover:underline"
        >
          Download RAW files <ExternalLink size={13} aria-hidden />
        </a>
      )}

      {open && (
        <div className="mt-3 space-y-2">
          {order.status === "paid" && (
            <button
              type="button"
              onClick={() => act.mutate({ action: "start" })}
              disabled={act.isPending}
              className="rounded-lg border border-ep-border px-3 py-1.5 text-sm font-semibold text-ep-navy disabled:opacity-60"
            >
              Mark as started
            </button>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              act.mutate({
                action: "deliver",
                deliveryLink: link,
                notes: notes || undefined,
              });
            }}
            className="space-y-2"
          >
            <input
              type="url"
              required
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https:// link to the edited set"
              className="w-full rounded-lg border border-ep-border px-3 py-2 text-sm"
            />
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              placeholder="Notes for Editheraphy QC (optional)"
              className="w-full rounded-lg border border-ep-border px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={act.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ep-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {act.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              )}
              {order.status === "quality_check"
                ? "Update delivery"
                : "Submit for QC"}
            </button>
          </form>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </li>
  );
}

// Paid orders from photographers matched to this studio — shown by client code,
// without prices. Editheraphy QCs and delivers to the client.
export function StudioOrdersPanel() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["studio-orders"],
    queryFn: async (): Promise<StudioOrder[]> => {
      const res = await fetch("/api/partners/orders", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not load orders");
      return (json.orders ?? []) as StudioOrder[];
    },
    refetchInterval: 60_000,
  });

  const active = (data ?? []).filter((o) => o.status !== "delivered");
  const recent = (data ?? [])
    .filter((o) => o.status === "delivered")
    .slice(0, 5);

  return (
    <section className="rounded-2xl border border-ep-border bg-white p-6">
      <h2 className="text-lg font-bold text-ep-navy">Client orders</h2>
      <p className="mt-1 text-sm text-ep-muted">
        Paid work from your matched clients. Submit the edited set for
        Editheraphy QC — we deliver it to the client.
      </p>
      {isLoading ? (
        <p className="py-6 text-sm text-ep-muted">Loading orders…</p>
      ) : error ? (
        <p className="py-6 text-sm text-red-600">{(error as Error).message}</p>
      ) : active.length === 0 && recent.length === 0 ? (
        <p className="py-6 text-sm text-ep-muted">No orders yet.</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {active.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
          {recent.map((o) => (
            <li
              key={o.id}
              className="flex items-center justify-between rounded-xl bg-ep-surface px-4 py-2 text-sm"
            >
              <span className="font-mono text-ep-navy">
                {o.ref} · {o.clientCode}
              </span>
              <span className="text-ep-muted">Delivered</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
