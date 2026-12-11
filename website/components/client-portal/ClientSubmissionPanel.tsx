"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Send, Sparkles, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { DriveLinkHelper } from "@/components/order/DriveLinkHelper";
import { StatusPill } from "@/components/partners/dashboard/StatusPill";
import { useClientSession } from "./ClientPortalShell";
import { ClientSubmissionSchema } from "@/lib/partner-portal-schemas";
import { notifyPartnerEvent } from "@/lib/notify-partner-event";
import type {
  PartnerAiRequestRow,
  PartnerAiRequestStatus,
} from "@/lib/partners-portal";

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

// Plain-language status labels — the photographer shouldn't see internal
// pipeline names.
const STATUS_LABEL: Record<PartnerAiRequestStatus, string> = {
  awaiting_ai_implementation: "Received",
  analyzing: "Being reviewed",
  ready_for_review: "Ready for your review",
  completed: "Delivered",
  cancelled: "Cancelled",
};

interface ClientProfile {
  id: string;
  business_name: string;
  code_name: string;
  default_style_preset: string | null;
}

export function ClientSubmissionPanel() {
  const session = useClientSession();
  const qc = useQueryClient();
  const [driveLink, setDriveLink] = useState("");
  const [stylePreset, setStylePreset] = useState("");
  const [instructions, setInstructions] = useState("");
  const [formError, setFormError] = useState("");
  const [sent, setSent] = useState(false);

  // business_name is not column-selectable for API roles (it's hidden from
  // studios), so the photographer reads their own profile through the
  // SECURITY DEFINER edi_my_client_profile() — scoped to auth.uid().
  const { data: profile } = useQuery({
    queryKey: ["client-profile", session.clientId],
    queryFn: async (): Promise<ClientProfile | null> => {
      const { data, error } = await supabase.rpc("edi_my_client_profile");
      if (error) throw new Error(error.message);
      const rows = (data as ClientProfile[] | null) ?? [];
      return rows[0] ?? null;
    },
  });

  const { data: teamName } = useQuery({
    queryKey: ["client-team", session.teamId],
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await supabase
        .from("edi_partner_teams")
        .select("display_name")
        .eq("id", session.teamId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data?.display_name ?? null;
    },
  });

  const { data: submissions, isLoading } = useQuery({
    queryKey: ["client-submissions"],
    queryFn: async (): Promise<PartnerAiRequestRow[]> => {
      const { data, error } = await supabase
        .from("edi_partner_ai_requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data as PartnerAiRequestRow[]) ?? [];
    },
  });

  // Pre-fill the saved style once the profile loads; the photographer can still
  // override it for this one submission.
  useEffect(() => {
    if (profile?.default_style_preset && stylePreset === "") {
      setStylePreset(profile.default_style_preset);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.default_style_preset]);

  const submit = useMutation({
    mutationFn: async () => {
      const parsed = ClientSubmissionSchema.safeParse({
        drive_link: driveLink,
        style_preset: stylePreset,
        instructions,
      });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Invalid input");
      }

      // The photographer describes needs in words rather than picking AI tools,
      // so the request is filed as 'custom' with their notes attached.
      const notes = [
        parsed.data.style_preset && `Style: ${parsed.data.style_preset}`,
        parsed.data.instructions && parsed.data.instructions,
      ]
        .filter(Boolean)
        .join("\n\n");

      // RLS (client path) forces partner_team_id to this client's real team and
      // submitted_by to auth.uid().
      const { data, error } = await supabase
        .from("edi_partner_ai_requests")
        .insert({
          partner_team_id: session.teamId,
          partner_client_id: session.clientId,
          drive_link: parsed.data.drive_link,
          requested_edit_types: ["custom"],
          custom_instructions: notes || null,
          submitted_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      // Fire-and-forget — emails the editing team that work has arrived. The
      // submission is already saved regardless.
      if (data?.id) notifyPartnerEvent("ai_request", data.id);
    },
    onSuccess: () => {
      setDriveLink("");
      setInstructions("");
      setFormError("");
      setSent(true);
      qc.invalidateQueries({ queryKey: ["client-submissions"] });
    },
    onError: (e: Error) => setFormError(e.message),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSent(false);
    submit.mutate();
  }

  const destination = teamName ?? "your editing team";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ep-navy">
          {profile?.business_name
            ? `Welcome, ${profile.business_name}`
            : "Send us your photos"}
        </h1>
        <p className="mt-1 text-sm text-ep-muted">
          Paste the link to your folder and hit send. {destination} will start
          editing, and Editheraphy handles the rest.
        </p>
      </div>

      {/* Submission form */}
      <section className="rounded-2xl border border-ep-border bg-white p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="drive"
              className="mb-1 block text-sm font-semibold text-ep-navy"
            >
              Link to your photos
            </label>
            <input
              id="drive"
              required
              value={driveLink}
              onChange={(e) => setDriveLink(e.target.value)}
              placeholder="https://drive.google.com/…"
              className="w-full rounded-lg border border-ep-border px-3 py-2.5 text-sm focus:border-ep-blue focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="style"
              className="mb-1 block text-sm font-semibold text-ep-navy"
            >
              Editing style{" "}
              <span className="font-normal text-ep-muted">
                (saved from your profile — change it any time)
              </span>
            </label>
            <input
              id="style"
              value={stylePreset}
              onChange={(e) => setStylePreset(e.target.value)}
              placeholder="e.g. Bright and natural, warm whites"
              className="w-full rounded-lg border border-ep-border px-3 py-2.5 text-sm focus:border-ep-blue focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="notes"
              className="mb-1 block text-sm font-semibold text-ep-navy"
            >
              Anything special?{" "}
              <span className="font-normal text-ep-muted">(optional)</span>
            </label>
            <textarea
              id="notes"
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. Remove the bins in the driveway, blue sky on the exteriors"
              className="w-full rounded-lg border border-ep-border px-3 py-2.5 text-sm focus:border-ep-blue focus:outline-none"
            />
          </div>

          {formError && <p className="text-sm text-red-600">{formError}</p>}
          {sent && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-ep-teal">
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              Sent — {destination} has it. You&apos;ll see it below.
            </p>
          )}

          <button
            type="submit"
            disabled={submit.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-ep-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ep-blue-hover disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden />
            {submit.isPending ? "Sending…" : `Send to ${destination}`}
          </button>
        </form>

        <div className="mt-6">
          <DriveLinkHelper />
        </div>
      </section>

      {/* AI recommendations — placeholder for a later session */}
      <section className="rounded-2xl border border-dashed border-ep-border bg-white/60 p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-ep-blue" aria-hidden />
          <h2 className="text-sm font-bold text-ep-navy">AI recommendations</h2>
          <StatusPill label="Coming soon" tone="amber" />
        </div>
        {/* PLACEHOLDER: Editheraphy will analyse each submission and suggest which
            AI tools reduce editing effort. The analysis job is not wired yet —
            populate this panel from edi_partner_ai_requests.ai_review_notes once
            it is. */}
        <p className="mt-2 text-sm text-ep-muted">
          Analysis pending. Soon, Editheraphy will look over each set you send
          and suggest which AI tools can speed up the work — before your editing
          team starts.
        </p>
      </section>

      {/* Past submissions */}
      <section className="rounded-2xl border border-ep-border bg-white p-6">
        <h2 className="text-lg font-bold text-ep-navy">Your submissions</h2>
        {isLoading ? (
          <p className="mt-3 text-sm text-ep-muted">Loading…</p>
        ) : !submissions || submissions.length === 0 ? (
          <p className="mt-3 text-sm text-ep-muted">
            Nothing sent yet — your first submission will show up here.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {submissions.map((s) => (
              <li
                key={s.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-ep-border/60 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-ep-navy">
                    {s.drive_link ?? "Submission"}
                  </p>
                  <p className="mt-0.5 text-xs text-ep-muted">
                    Sent {new Date(s.created_at).toLocaleDateString()}
                  </p>
                </div>
                <StatusPill
                  label={STATUS_LABEL[s.status]}
                  tone={STATUS_TONE[s.status]}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
