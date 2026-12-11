"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Job = {
  id: string;
  status: string;
  editor_verdict: string | null;
  input_storage_path: string | null;
  output_storage_path: string | null;
};
type Run = {
  id: string;
  status: string;
  removal_instructions: string;
  created_at: string;
  edi_ai_edit_jobs: Job[];
};
const tags = [
  "geometry_drift",
  "incomplete_removal",
  "texture_artifact",
  "shadow_mismatch",
  "unintended_removal",
  "color_shift",
];

async function api(path: string, init?: RequestInit) {
  const { data } = await supabase.auth.getSession();
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token}`,
      ...init?.headers,
    },
  });
  const body = await response.json();
  if (!response.ok)
    throw new Error(
      typeof body.error === "string" ? body.error : "Request failed",
    );
  return body.data;
}

function Comparison({ job, reload }: { job: Job; reload: () => void }) {
  const [urls, setUrls] = useState<{ before?: string; after?: string }>({});
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState<"side" | "flicker" | "difference">("side");
  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    Promise.all(
      ["before", "after"].map(
        async (kind) =>
          [
            kind,
            (
              await api(
                `/api/partners/ai-workflows/jobs/${job.id}/assets?kind=${kind}`,
              )
            ).url,
          ] as const,
      ),
    )
      .then((x) => setUrls(Object.fromEntries(x)))
      .catch(() => undefined);
  }, [job.id]);
  async function verdict(value: string) {
    await api(`/api/partners/ai-workflows/jobs/${job.id}/review`, {
      method: "POST",
      body: JSON.stringify({
        verdict: value,
        failureTags: value === "approved" ? [] : selected,
      }),
    });
    reload();
  }
  const imageClass =
    mode === "difference" ? "mix-blend-difference opacity-80" : "";
  return (
    <article className="rounded-2xl border border-ep-border bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-ep-navy">Quality review</p>
          <p className="text-xs text-ep-muted">
            Synchronized zoom · private previews expire in 5 minutes
          </p>
        </div>
        <div className="flex gap-2">
          {(["side", "flicker", "difference"] as const).map((x) => (
            <button
              key={x}
              onClick={() => setMode(x)}
              className={`rounded-md px-3 py-1 text-xs ${mode === x ? "bg-ep-navy text-white" : "bg-ep-surface text-ep-navy"}`}
            >
              {x}
            </button>
          ))}
        </div>
      </div>
      <input
        aria-label="Synchronized zoom"
        type="range"
        min="1"
        max="3"
        step="0.1"
        value={zoom}
        onChange={(e) => setZoom(Number(e.target.value))}
        className="mb-3 w-full"
      />
      <div
        className={`grid overflow-hidden rounded-xl bg-slate-900 ${mode === "side" ? "sm:grid-cols-2" : "relative"}`}
      >
        {urls.before && (
          <div
            className={
              mode === "side"
                ? "relative aspect-[4/3] overflow-hidden"
                : "relative aspect-[4/3] overflow-hidden"
            }
          >
            <img
              src={urls.before}
              alt="Original exterior"
              className="h-full w-full object-contain transition-transform"
              style={{ transform: `scale(${zoom})` }}
            />
            <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-1 text-xs text-white">
              Before
            </span>
          </div>
        )}
        {urls.after && (
          <div
            className={`${mode === "side" ? "relative aspect-[4/3] overflow-hidden" : "absolute inset-0 overflow-hidden"} ${mode === "flicker" ? "animate-pulse" : ""}`}
          >
            <img
              src={urls.after}
              alt="AI edited exterior"
              className={`h-full w-full object-contain transition-transform ${imageClass}`}
              style={{ transform: `scale(${zoom})` }}
            />
            <span className="absolute right-2 top-2 rounded bg-black/70 px-2 py-1 text-xs text-white">
              After
            </span>
          </div>
        )}
      </div>
      <fieldset className="mt-4">
        <legend className="text-xs font-semibold text-ep-navy">
          Failure tags (required for retry or manual edit)
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <label
              key={tag}
              className="rounded-full border border-ep-border px-3 py-1 text-xs"
            >
              <input
                type="checkbox"
                className="mr-1.5"
                checked={selected.includes(tag)}
                onChange={() =>
                  setSelected((s) =>
                    s.includes(tag) ? s.filter((x) => x !== tag) : [...s, tag],
                  )
                }
              />
              {tag.replaceAll("_", " ")}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={() => verdict("approved")}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Approve
        </button>
        <button
          disabled={!selected.length}
          onClick={() => verdict("retry_requested")}
          className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
        >
          Request retry
        </button>
        <button
          disabled={!selected.length}
          onClick={() => verdict("manual_edit_required")}
          className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
        >
          Manual edit required
        </button>
        {job.editor_verdict === "approved" && (
          <button
            onClick={async () => {
              await api(`/api/partners/ai-workflows/jobs/${job.id}/deliver`, {
                method: "POST",
                body: "{}",
              });
              reload();
            }}
            className="rounded-lg bg-ep-blue px-4 py-2 text-sm font-semibold text-white"
          >
            Promote to delivery
          </button>
        )}
      </div>
    </article>
  );
}

export function ExteriorRemovalWorkspace() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [error, setError] = useState("");
  const load = () =>
    api("/api/partners/ai-workflows")
      .then(setRuns)
      .catch((e) => setError(e.message));
  // load returns a Promise; useEffect's callback must return void or a
  // cleanup function, so call it inside the effect rather than passing it.
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="space-y-6">
      <header>
        <Link href="/partners/dashboard" className="text-sm text-ep-blue">
          ← Studio dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-ep-navy">
          Exterior object removal
        </h1>
        <p className="mt-1 text-sm text-ep-muted">
          Production queue and human quality gate. Drive is used only to import
          files you explicitly select.
        </p>
      </header>
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}
      {runs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ep-border bg-white p-10 text-center text-sm text-ep-muted">
          No production exterior-removal workflows yet. Create one from Request
          AI editing on the dashboard.
        </div>
      ) : (
        runs.map((run) => (
          <section key={run.id} className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-ep-navy">
                  {run.removal_instructions}
                </p>
                <p className="text-xs text-ep-muted">
                  {new Date(run.created_at).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-ep-surface px-3 py-1 text-xs font-semibold text-ep-navy">
                  {run.status.replaceAll("_", " ")}
                </span>
                {["queued", "processing"].includes(run.status) && (
                  <button
                    onClick={async () => {
                      await api("/api/partners/ai-workflows/execute", {
                        method: "POST",
                        body: JSON.stringify({ workflowRunId: run.id }),
                      });
                      load();
                    }}
                    className="rounded-lg bg-ep-blue px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Check provider
                  </button>
                )}
              </div>
            </div>
            {run.edi_ai_edit_jobs
              ?.filter((j) => j.status === "ready")
              .map((job) => (
                <Comparison key={job.id} job={job} reload={load} />
              ))}
          </section>
        ))
      )}
    </div>
  );
}
