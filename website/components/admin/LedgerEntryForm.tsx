"use client";

import { type FC, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

interface ClientOption {
  id: string;
  business_name: string;
}

interface Props {
  teamId: string;
  clients: ClientOption[];
}

// Admin-only credit adjustment. Only the two operator-writable reasons are
// offered — ai_usage_debit / client_free_tier are system-generated once AI
// billing exists and are deliberately not postable from here. The running
// balance is computed server-side; this form never sends one.
export const LedgerEntryForm: FC<Props> = ({ teamId, clients }) => {
  const router = useRouter();
  const [reason, setReason] = useState<"referral_grant" | "admin_adjustment">(
    "referral_grant",
  );
  const [amount, setAmount] = useState("");
  const [clientId, setClientId] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setMessage("");

    const res = await fetch(`/api/admin/partners/${teamId}/ledger`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reason,
        deltaDollars: Number(amount),
        partnerClientId: clientId || null,
        notes: notes.trim() || undefined,
      }),
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      setStatus("error");
      setMessage(json.error ?? "Could not record the entry.");
      return;
    }

    setStatus("ok");
    setMessage("Ledger entry recorded.");
    setAmount("");
    setNotes("");
    setClientId("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">
            Reason
          </label>
          <select
            value={reason}
            onChange={(e) =>
              setReason(e.target.value as "referral_grant" | "admin_adjustment")
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="referral_grant">Referral / signup grant</option>
            <option value="admin_adjustment">Manual adjustment</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">
            Amount (USD)
          </label>
          <input
            type="number"
            required
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 3.00 (negative to deduct)"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <p
            className="mt-1 text-xs text-gray-400"
            title="Eligibility for a grant — referral count, team performance, client feedback — is an operator judgement call today. Nothing about it is automated."
          >
            Grants are typically $3–$15. Eligibility is your judgement call —
            not automated.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">
            Attribute to a client (optional)
          </label>
          <select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">Team-wide</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.business_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">
            Notes (optional)
          </label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Why this entry exists"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {message && (
        <p
          className={`text-sm ${status === "error" ? "text-red-600" : "text-teal"}`}
        >
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "saving"}
        className="rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy/90 disabled:opacity-60"
      >
        {status === "saving" ? "Recording…" : "Record entry"}
      </button>
    </form>
  );
};
