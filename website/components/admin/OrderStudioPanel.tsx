"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { safeHref } from "@/lib/safe-url";

interface OrderStudioPanelProps {
  orderId: string;
  assignedTeamId: string | null;
  clientCode: string | null;
  teamDeliveryLink: string | null;
  teamNotes: string | null;
  teamDeliveredAt: string | null;
  teams: { id: string; name: string }[];
}

export function OrderStudioPanel(props: OrderStudioPanelProps) {
  const router = useRouter();
  const [teamId, setTeamId] = useState(props.assignedTeamId ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const delivered = safeHref(props.teamDeliveryLink);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/orders/${props.orderId}/studio`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId: teamId || null }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Could not save");
      setMessage({ ok: true, text: "Studio updated." });
      router.refresh();
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Could not save",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 bg-white rounded-xl border border-gray-200 p-5 text-sm">
      <h2 className="font-semibold text-gray-700">Editing studio</h2>
      <p className="mt-1 text-xs text-gray-500">
        The studio sees this order as client{" "}
        <span className="font-mono">{props.clientCode ?? "—"}</span> with no
        price or contact details.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <select
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Unassigned (in-house)</option>
          {props.teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={save}
          disabled={busy || teamId === (props.assignedTeamId ?? "")}
          className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {props.assignedTeamId ? "Re-route" : "Assign"}
        </button>
      </div>
      {delivered && (
        <div className="mt-4 rounded-lg bg-amber-50 p-3">
          <p className="text-xs font-semibold text-amber-800">
            Studio delivered
            {props.teamDeliveredAt
              ? ` · ${new Date(props.teamDeliveredAt).toLocaleString("en-US")}`
              : ""}{" "}
            — QC, then deliver below
          </p>
          <a
            href={delivered}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block break-all text-teal hover:underline"
          >
            {delivered}
          </a>
          {props.teamNotes && (
            <p className="mt-1 whitespace-pre-wrap text-gray-700">
              {props.teamNotes}
            </p>
          )}
        </div>
      )}
      {message && (
        <p
          className={`mt-2 text-xs ${message.ok ? "text-green-700" : "text-red-600"}`}
          role="status"
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
