"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SettleInvoice({ invoiceId }: { invoiceId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function settle() {
    if (!window.confirm("Mark this invoice as paid?")) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/worksets?billing=1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "settle_invoice", invoiceId }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Could not settle this invoice.");
      }
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not settle this invoice.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button className="rounded border px-3 py-1 text-sm font-semibold disabled:opacity-50" disabled={pending} onClick={settle}>
        {pending ? "Saving…" : "Mark paid"}
      </button>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}
