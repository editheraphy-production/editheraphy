"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2 } from "lucide-react";
import { safeHref } from "@/lib/safe-url";
import {
  SAMPLE_SERVICE_LABELS,
  SAMPLE_STATUS_LABELS,
  type SampleService,
  type TeamSafeSample,
} from "@/lib/samples";

const OPEN = ["assigned", "changes_requested", "team_delivered"];

function DeliverForm({ sample }: { sample: TeamSafeSample }) {
  const qc = useQueryClient();
  const [link, setLink] = useState(sample.team_delivery_link ?? "");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const deliver = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/partners/samples/${sample.id}/deliver`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deliveryLink: link, notes: notes || undefined }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not submit");
    },
    onSuccess: () => {
      setError("");
      setNotes("");
      qc.invalidateQueries({ queryKey: ["partner-samples"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        deliver.mutate();
      }}
      className="mt-3 space-y-2"
    >
      <input
        type="url"
        required
        value={link}
        onChange={(e) => setLink(e.target.value)}
        placeholder="https:// link to your edited sample folder"
        className="w-full rounded-lg border border-ep-border px-3 py-2 text-sm"
      />
      <input
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        maxLength={2000}
        placeholder="Notes for Editheraphy QC (optional)"
        className="w-full rounded-lg border border-ep-border px-3 py-2 text-sm"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={deliver.isPending}
        className="inline-flex items-center gap-1.5 rounded-lg bg-ep-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
      >
        {deliver.isPending && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        )}
        {sample.status === "team_delivered"
          ? "Update delivery"
          : "Submit for QC"}
      </button>
    </form>
  );
}

// Free samples Editheraphy assigned to this studio. Clients are identified only
// by code — the API never returns photographer identity.
export function SampleQueuePanel() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["partner-samples"],
    queryFn: async (): Promise<TeamSafeSample[]> => {
      const res = await fetch("/api/partners/samples", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not load samples");
      return (json.samples ?? []) as TeamSafeSample[];
    },
    refetchInterval: 60_000,
  });

  const open = (data ?? []).filter((s) => OPEN.includes(s.status));
  const done = (data ?? []).filter((s) => !OPEN.includes(s.status)).slice(0, 5);

  return (
    <section className="rounded-2xl border border-ep-border bg-white p-6">
      <h2 className="text-lg font-bold text-ep-navy">Sample requests</h2>
      <p className="mt-1 text-sm text-ep-muted">
        Free samples Editheraphy routed to you. Win the client by nailing their
        style — they approve before any match is made.
      </p>

      {isLoading ? (
        <p className="py-6 text-sm text-ep-muted">Loading samples…</p>
      ) : error ? (
        <p className="py-6 text-sm text-red-600">{(error as Error).message}</p>
      ) : open.length === 0 && done.length === 0 ? (
        <p className="py-6 text-sm text-ep-muted">No samples assigned yet.</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {open.map((s) => {
            const files = safeHref(s.file_link);
            return (
              <li key={s.id} className="rounded-xl border border-ep-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-sm font-bold text-ep-navy">
                    Client {s.client_code}
                  </p>
                  <span className="rounded-full bg-ep-blue/10 px-2.5 py-1 text-xs font-semibold text-ep-blue">
                    {SAMPLE_STATUS_LABELS[s.status]}
                  </span>
                </div>
                <p className="mt-2 text-sm text-ep-navy">
                  {s.services
                    .map((x) => SAMPLE_SERVICE_LABELS[x as SampleService] ?? x)
                    .join(" · ")}
                </p>
                {s.style_notes && (
                  <p className="mt-1 whitespace-pre-wrap text-sm text-ep-muted">
                    {s.style_notes}
                  </p>
                )}
                {s.status === "changes_requested" && s.client_feedback && (
                  <p className="mt-2 rounded-lg bg-ep-amber/10 p-2 text-sm text-ep-navy">
                    <strong>Client feedback:</strong> {s.client_feedback}
                  </p>
                )}
                {files && (
                  <a
                    href={files}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-sm text-ep-blue hover:underline"
                  >
                    Download originals <ExternalLink size={13} aria-hidden />
                  </a>
                )}
                <DeliverForm sample={s} />
              </li>
            );
          })}
          {done.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between rounded-xl bg-ep-surface px-4 py-2 text-sm"
            >
              <span className="font-mono text-ep-navy">{s.client_code}</span>
              <span className="text-ep-muted">
                {SAMPLE_STATUS_LABELS[s.status]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
