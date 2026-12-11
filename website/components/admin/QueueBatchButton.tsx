"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

interface QueueBatchButtonProps {
  orderId: string;
}

export function QueueBatchButton({ orderId }: QueueBatchButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleQueue() {
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/queue-batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          editType: "sky_replacement",
          imageCount: 1,
        }),
      });
      const json = await res.json();
      if (json.error) {
        setMessage("Could not queue batch.");
        return;
      }
      setMessage("Overnight batch queued.");
      router.refresh();
    } catch {
      setMessage("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 pt-4 border-t border-gray-100">
      <p className="text-sm font-medium text-gray-700 mb-2">Overnight batch</p>
      <Button
        type="button"
        variant="ghost"
        onClick={handleQueue}
        disabled={loading}
      >
        {loading ? "Queuing…" : "Queue AI batch for QA"}
      </Button>
      {message && <p className="text-xs text-teal mt-2">{message}</p>}
    </div>
  );
}
