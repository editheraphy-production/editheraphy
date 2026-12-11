"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function SampleDecisionForm({ token }: { token: string }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState<null | "approve" | "request_changes">(
    null,
  );
  const [error, setError] = useState("");

  async function submit(decision: "approve" | "request_changes") {
    if (decision === "request_changes" && feedback.trim().length < 3) {
      setError("Tell the studio what to change.");
      return;
    }
    setError("");
    setPending(decision);
    try {
      const res = await fetch(`/api/samples/${token}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          feedback: feedback.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Something went wrong");
      const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
      w.dataLayer?.push({ event: `sample_${decision}` });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      <label
        htmlFor="sample-feedback"
        className="block text-sm font-medium text-ep-navy"
      >
        Feedback for the studio (required if you want changes)
      </label>
      <textarea
        id="sample-feedback"
        rows={3}
        maxLength={2000}
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
        placeholder="e.g. Love it. Slightly warmer interiors next time."
        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ep-teal"
      />
      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => submit("approve")}
          disabled={pending !== null}
          className="btn-primary inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {pending === "approve" && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          )}
          Approve & match me
        </button>
        <button
          type="button"
          onClick={() => submit("request_changes")}
          disabled={pending !== null}
          className="btn-outline inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {pending === "request_changes" && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          )}
          Request changes
        </button>
      </div>
    </div>
  );
}
