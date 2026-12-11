"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, RefreshCw, Wand2, Check } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { usePartnerSession } from "./PartnerDashboardShell";
import { StatusPill } from "./StatusPill";
import {
  suggestionText,
  type AiReviewCycleRow,
  type AiReviewStatus,
} from "@/lib/partners-portal";

const STATUS_TONE: Record<AiReviewStatus, "amber" | "blue" | "teal" | "green"> =
  {
    awaiting_ai_implementation: "amber",
    open: "blue",
    in_review: "teal",
    complete: "green",
  };

const STATUS_LABEL: Record<AiReviewStatus, string> = {
  awaiting_ai_implementation: "Awaiting AI review",
  open: "Open",
  in_review: "In review",
  complete: "Complete",
};

// RLS scopes review cycles to the signed-in editor's team.
async function fetchCycles(): Promise<AiReviewCycleRow[]> {
  const { data, error } = await supabase
    .from("edi_ai_review_cycles")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as AiReviewCycleRow[]) ?? [];
}

// A "subject" is the thing being reviewed — an order, or an AI request. Cycles
// accumulate one row per round against the same subject, so the panel shows the
// newest round per subject and keeps earlier rounds as history.
function subjectKey(c: AiReviewCycleRow): string {
  return c.ai_request_id ?? c.order_id ?? c.id;
}

export function ReviewCyclePanel() {
  const session = usePartnerSession();
  const qc = useQueryClient();
  const [actionError, setActionError] = useState("");

  const { data: cycles, isLoading } = useQuery({
    queryKey: ["review-cycles"],
    queryFn: fetchCycles,
  });

  const act = useMutation({
    mutationFn: async ({
      cycle,
      action,
    }: {
      cycle: AiReviewCycleRow;
      action: "fixed_resubmitted" | "ai_autofix_requested" | "accepted";
    }) => {
      if (action === "fixed_resubmitted") {
        // A resubmission opens a NEW round against the same subject, so the
        // earlier round's suggestions stay on the record.
        const { error } = await supabase.from("edi_ai_review_cycles").insert({
          partner_team_id: session.teamId,
          order_id: cycle.order_id,
          ai_request_id: cycle.ai_request_id,
          round_number: cycle.round_number + 1,
          editor_response: "fixed_resubmitted",
          // No AI review job exists yet, so the new round waits for one.
          status: "awaiting_ai_implementation",
        });
        if (error) throw new Error(error.message);
        return;
      }

      // Auto-fix request and acceptance both resolve the CURRENT round.
      const { error } = await supabase
        .from("edi_ai_review_cycles")
        .update({
          editor_response: action,
          status: action === "accepted" ? "complete" : cycle.status,
        })
        .eq("id", cycle.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      setActionError("");
      qc.invalidateQueries({ queryKey: ["review-cycles"] });
    },
    onError: (e: Error) => setActionError(e.message),
  });

  // Newest round per subject; the rest become the round history.
  const latestBySubject = new Map<string, AiReviewCycleRow>();
  const roundsBySubject = new Map<string, number>();
  for (const c of cycles ?? []) {
    const k = subjectKey(c);
    roundsBySubject.set(k, (roundsBySubject.get(k) ?? 0) + 1);
    const current = latestBySubject.get(k);
    if (!current || c.round_number > current.round_number) {
      latestBySubject.set(k, c);
    }
  }
  const openCycles = [...latestBySubject.values()];

  return (
    <section className="rounded-2xl border border-ep-border bg-white p-6">
      <div className="flex items-center gap-2 text-ep-blue">
        <ClipboardCheck className="h-5 w-5" aria-hidden />
        <h2 className="text-lg font-bold text-ep-navy">Final quality review</h2>
      </div>
      <p className="mt-1 text-sm text-ep-muted">
        Before a set goes back to your client, Editheraphy&apos;s AI checks it
        and lists anything worth another look. Fix and resubmit, or have the AI
        apply the fixes for you.
      </p>

      {actionError && (
        <p className="mt-3 text-sm text-red-600">{actionError}</p>
      )}

      {isLoading ? (
        <p className="mt-5 text-sm text-ep-muted">Loading reviews…</p>
      ) : openCycles.length === 0 ? (
        <p className="mt-5 text-sm text-ep-muted">
          No reviews yet. When a set is checked, its suggestions appear here.
        </p>
      ) : (
        <ul className="mt-5 space-y-4">
          {openCycles.map((c) => {
            const rounds = roundsBySubject.get(subjectKey(c)) ?? 1;
            const done = c.status === "complete";
            const suggestions = Array.isArray(c.ai_suggestions)
              ? c.ai_suggestions
              : [];
            return (
              <li
                key={c.id}
                className="rounded-xl border border-ep-border/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ep-navy">
                      Round {c.round_number}
                      {rounds > 1 && (
                        <span className="ml-2 font-normal text-ep-muted">
                          ({rounds} rounds so far)
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-ep-muted">
                      {new Date(c.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <StatusPill
                    label={STATUS_LABEL[c.status]}
                    tone={STATUS_TONE[c.status]}
                  />
                </div>

                {/* Suggestions checklist */}
                {suggestions.length > 0 ? (
                  <ul className="mt-3 space-y-1.5">
                    {suggestions.map((s, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-sm text-ep-navy"
                      >
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ep-teal"
                          aria-hidden
                        />
                        {suggestionText(s)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 rounded-lg bg-ep-blue/5 px-3 py-2 text-xs text-ep-muted">
                    No suggestions on this round yet — the AI review isn&apos;t
                    wired up, so this list stays empty for now.
                  </p>
                )}

                {c.editor_response && (
                  <p className="mt-3 text-xs text-ep-muted">
                    Your last response:{" "}
                    <span className="font-medium text-ep-navy">
                      {c.editor_response.replace(/_/g, " ")}
                    </span>
                  </p>
                )}

                {!done && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        act.mutate({ cycle: c, action: "fixed_resubmitted" })
                      }
                      disabled={act.isPending}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-ep-blue px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-ep-blue-hover disabled:opacity-60"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                      Fixed — review again
                    </button>
                    <button
                      onClick={() =>
                        act.mutate({ cycle: c, action: "ai_autofix_requested" })
                      }
                      disabled={act.isPending}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-ep-border px-3 py-1.5 text-xs font-semibold text-ep-navy transition-colors hover:border-ep-blue hover:text-ep-blue disabled:opacity-60"
                    >
                      <Wand2 className="h-3.5 w-3.5" aria-hidden />
                      Let AI fix these
                    </button>
                    <button
                      onClick={() =>
                        act.mutate({ cycle: c, action: "accepted" })
                      }
                      disabled={act.isPending}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-ep-border px-3 py-1.5 text-xs font-semibold text-ep-navy transition-colors hover:border-ep-teal hover:text-ep-teal disabled:opacity-60"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden />
                      Accept as final
                    </button>
                  </div>
                )}

                {c.editor_response === "ai_autofix_requested" && (
                  <p className="mt-3 text-xs text-ep-amber">
                    AI auto-fix requested — billed to your team&apos;s AI usage
                    once processing is live.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
