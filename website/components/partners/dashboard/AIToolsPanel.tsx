"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { usePartnerSession } from "./PartnerDashboardShell";
import { StatusPill } from "./StatusPill";
import { AiRequestSchema } from "@/lib/partner-portal-schemas";
import { notifyPartnerEvent } from "@/lib/notify-partner-event";
import {
  AI_EDIT_TYPES,
  type AiEditType,
  type PartnerAiRequestRow,
  type PartnerAiRequestStatus,
} from "@/lib/partners-portal";

// Studios only ever see a client's Editheraphy code name — business_name and
// contact_email are not even selectable under the editor's session (column
// grants in 14-editheraphy-sample-matching.sql).
interface ClientOption {
  id: string;
  code_name: string;
}

const STATUS_TONE: Record<
  PartnerAiRequestStatus,
  "amber" | "blue" | "teal" | "green" | "gray"
> = {
  awaiting_ai_implementation: "amber",
  analyzing: "blue",
  ready_for_review: "teal",
  completed: "green",
  cancelled: "gray",
};

const EDIT_TYPE_LABEL = new Map(AI_EDIT_TYPES.map((t) => [t.value, t.label]));

async function fetchClientOptions(): Promise<ClientOption[]> {
  const { data, error } = await supabase
    .from("edi_partner_clients")
    .select("id, code_name")
    .order("code_name", { ascending: true });
  if (error) throw new Error(error.message);
  return (data as ClientOption[]) ?? [];
}

async function fetchAiRequests(): Promise<PartnerAiRequestRow[]> {
  const { data, error } = await supabase
    .from("edi_partner_ai_requests")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as PartnerAiRequestRow[]) ?? [];
}

export function AIToolsPanel() {
  const session = usePartnerSession();
  const qc = useQueryClient();
  const [clientId, setClientId] = useState("");
  const [driveLink, setDriveLink] = useState("");
  const [editTypes, setEditTypes] = useState<AiEditType[]>([]);
  const [instructions, setInstructions] = useState("");
  const [driveFileIds, setDriveFileIds] = useState("");
  const [styleProfile, setStyleProfile] = useState("");
  const [formError, setFormError] = useState("");

  const { data: clients } = useQuery({
    queryKey: ["partner-clients-min"],
    queryFn: fetchClientOptions,
  });
  const { data: requests, isLoading } = useQuery({
    queryKey: ["ai-requests"],
    queryFn: fetchAiRequests,
  });

  function toggleEditType(v: AiEditType) {
    setEditTypes((prev) =>
      prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v],
    );
  }

  const submit = useMutation({
    mutationFn: async () => {
      if (
        editTypes.length === 1 &&
        editTypes[0] === "object_removal_exterior"
      ) {
        const fileIds = driveFileIds
          .split(/[\n,]/)
          .map((value) => value.trim())
          .filter(Boolean);
        if (!driveLink || fileIds.length === 0) {
          throw new Error(
            "A Drive location and at least one explicitly selected file ID are required",
          );
        }
        const { data: auth } = await supabase.auth.getSession();
        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.session?.access_token}`,
        };
        const created = await fetch("/api/partners/ai-workflows", {
          method: "POST",
          headers,
          body: JSON.stringify({
            partnerClientId: clientId,
            source: {
              kind: "google_drive",
              location: driveLink,
              selectedFileIds: fileIds,
            },
            removalInstructions: instructions,
            clientStyleProfile: { preset: styleProfile || undefined },
            deliveryFormat: {
              mimeType: "image/jpeg",
              colorSpace: "sRGB",
              quality: 92,
              preserveDimensions: true,
            },
            provider: "bfl",
            generationParameters: {},
          }),
        });
        const createdBody = await created.json();
        if (!created.ok) {
          throw new Error(
            typeof createdBody.error === "string"
              ? createdBody.error
              : "Could not create production workflow",
          );
        }
        const runId = createdBody.data.id as string;
        const imported = await fetch("/api/partners/ai-workflows/import", {
          method: "POST",
          headers,
          body: JSON.stringify({ workflowRunId: runId, fileIds }),
        });
        if (!imported.ok)
          throw new Error("Workflow saved, but Drive import failed");
        const executed = await fetch("/api/partners/ai-workflows/execute", {
          method: "POST",
          headers,
          body: JSON.stringify({ workflowRunId: runId }),
        });
        if (!executed.ok)
          throw new Error("Inputs imported, but execution could not be queued");
        return;
      }
      const parsed = AiRequestSchema.safeParse({
        partner_client_id: clientId,
        drive_link: driveLink,
        requested_edit_types: editTypes,
        custom_instructions: instructions,
      });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Invalid input");
      }
      // RLS (editor path) requires the client to belong to this team and
      // submitted_by = auth.uid(). status stays awaiting_ai_implementation.
      const { data, error } = await supabase
        .from("edi_partner_ai_requests")
        .insert({
          partner_team_id: session.teamId,
          partner_client_id: parsed.data.partner_client_id,
          drive_link: parsed.data.drive_link || null,
          requested_edit_types: parsed.data.requested_edit_types,
          custom_instructions: parsed.data.custom_instructions || null,
          submitted_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      // Fire-and-forget — the request is already saved.
      if (data?.id) notifyPartnerEvent("ai_request", data.id);
    },
    onSuccess: () => {
      setClientId("");
      setDriveLink("");
      setEditTypes([]);
      setInstructions("");
      setDriveFileIds("");
      setStyleProfile("");
      setFormError("");
      qc.invalidateQueries({ queryKey: ["ai-requests"] });
    },
    onError: (e: Error) => setFormError(e.message),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submit.mutate();
  }

  const noClients = !clients || clients.length === 0;

  return (
    <section className="rounded-2xl border border-ep-border bg-white p-6">
      <div className="flex items-center gap-2 text-ep-blue">
        <Sparkles className="h-5 w-5" aria-hidden />
        <h2 className="text-lg font-bold text-ep-navy">Request AI editing</h2>
      </div>
      <p className="mt-1 text-sm text-ep-muted">
        Send a Drive link and the edits you need. Editheraphy&apos;s AI handles
        the repetitive work; a human editor finishes it.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <select
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          className="w-full rounded-lg border border-ep-border px-3 py-2 text-sm"
        >
          <option value="">
            {noClients ? "No matched clients yet" : "Select client…"}
          </option>
          {clients?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code_name}
            </option>
          ))}
        </select>

        <input
          value={driveLink}
          onChange={(e) => setDriveLink(e.target.value)}
          placeholder="Google Drive link (optional)"
          className="w-full rounded-lg border border-ep-border px-3 py-2 text-sm"
        />

        {editTypes.length === 1 &&
          editTypes[0] === "object_removal_exterior" && (
            <div className="space-y-3 rounded-xl border border-ep-blue/20 bg-ep-blue/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ep-blue">
                Production workflow
              </p>
              <textarea
                value={driveFileIds}
                onChange={(e) => setDriveFileIds(e.target.value)}
                placeholder="Explicit Drive file IDs — one per line (folders are never shared with the provider)"
                rows={3}
                className="w-full rounded-lg border border-ep-border px-3 py-2 text-sm"
              />
              <input
                value={styleProfile}
                onChange={(e) => setStyleProfile(e.target.value)}
                placeholder="Client/style profile (optional)"
                className="w-full rounded-lg border border-ep-border px-3 py-2 text-sm"
              />
              <p className="text-xs text-ep-muted">
                Delivery: JPEG · sRGB · quality 92 · original dimensions
              </p>
            </div>
          )}

        <fieldset>
          <legend className="mb-2 text-xs font-semibold text-ep-navy">
            Edit types
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {AI_EDIT_TYPES.map((t) => (
              <label
                key={t.value}
                className="flex items-center gap-2 text-sm text-ep-navy"
              >
                <input
                  type="checkbox"
                  checked={editTypes.includes(t.value)}
                  onChange={() => toggleEditType(t.value)}
                  className="h-4 w-4 rounded border-ep-border text-ep-blue"
                />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>

        <textarea
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Specific instructions (optional)"
          rows={2}
          className="w-full rounded-lg border border-ep-border px-3 py-2 text-sm"
        />

        {formError && <p className="text-sm text-red-600">{formError}</p>}

        <button
          type="submit"
          disabled={submit.isPending || noClients}
          className="rounded-lg bg-ep-blue px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-ep-blue-hover disabled:opacity-60"
        >
          {submit.isPending ? "Sending…" : "Send AI editing request"}
        </button>
      </form>

      <div className="mt-6 border-t border-ep-border pt-5">
        <p className="mb-3 text-sm font-semibold text-ep-navy">Your requests</p>
        {isLoading ? (
          <p className="text-sm text-ep-muted">Loading…</p>
        ) : !requests || requests.length === 0 ? (
          <p className="text-sm text-ep-muted">No AI requests yet.</p>
        ) : (
          <ul className="space-y-2">
            {requests.map((r) => (
              <li
                key={r.id}
                className="rounded-lg border border-ep-border/60 p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-ep-navy">
                    {r.requested_edit_types
                      .map((t) => EDIT_TYPE_LABEL.get(t) ?? t)
                      .join(", ") || "AI edit request"}
                  </p>
                  <StatusPill
                    label={r.status.replace(/_/g, " ")}
                    tone={STATUS_TONE[r.status]}
                  />
                </div>
                <p className="mt-1 text-xs text-ep-muted">
                  {new Date(r.created_at).toLocaleDateString()}
                </p>
                {r.status === "awaiting_ai_implementation" && (
                  <p className="mt-1 text-xs text-ep-amber">
                    Coming soon — AI processing isn&apos;t live yet; your
                    request is queued.
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
