"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function QuickAssignSample({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function assign() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/samples/${id}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "quick_assign" }),
      });
      if (response.status === 401) {
        window.location.assign("/admin/login");
        return;
      }
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error);
      }
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not assign the sample. Try again.");
    } finally {
      setPending(false);
    }
  }

  return <div className="mt-1">
    <button type="button" className="whitespace-nowrap rounded border px-2 py-1 text-xs font-semibold text-blue-700 disabled:opacity-50" disabled={pending} onClick={assign}>
      {pending ? "Assigning…" : "Quick assign"}
    </button>
    {error && <p className="mt-1 text-xs text-red-700" role="alert">{error}</p>}
  </div>;
}
