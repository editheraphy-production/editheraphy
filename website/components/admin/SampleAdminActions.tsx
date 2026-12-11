"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { SampleStatus } from "@/lib/samples";

const Spinner = ({ on }: { on: boolean }) =>
    on ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null;

interface TeamOption {
  id: string;
  name: string;
  active: boolean;
}

interface SampleAdminActionsProps {
  sampleId: string;
  status: SampleStatus;
  assignedTeamId: string | null;
  requestedTeamId: string | null;
  teamDeliveryLink: string | null;
  adminNotes: string | null;
  teams: TeamOption[];
}

const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal";

export function SampleAdminActions(props: SampleAdminActionsProps) {
  const router = useRouter();
  const activeTeams = props.teams.filter((team) => team.active);
  const [teamId, setTeamId] = useState(
    [props.assignedTeamId, props.requestedTeamId].find((id) => activeTeams.some((team) => team.id === id)) ??
      activeTeams[0]?.id ?? "",
  );
  const [deliveredLink, setDeliveredLink] = useState(
    props.teamDeliveryLink ?? "",
  );
  const [clientNote, setClientNote] = useState("");
  const [notes, setNotes] = useState(props.adminNotes ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  async function run(action: string, payload: Record<string, unknown>) {
    setBusy(action);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/samples/${props.sampleId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Action failed");
      setMessage({ ok: true, text: "Saved." });
      router.refresh();
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Action failed",
      });
    } finally {
      setBusy(null);
    }
  }

  const canAssign = ["requested", "assigned", "changes_requested"].includes(
    props.status,
  );
  const canSend =
    Boolean(props.assignedTeamId) &&
    ["assigned", "team_delivered", "changes_requested"].includes(props.status);
  const closed = ["approved", "declined", "cancelled"].includes(props.status);

  return (
    <aside className="space-y-5">
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-bold text-navy">1. Assign to a studio</h2>
        <p className="mt-1 text-xs text-gray-500">
          The studio is emailed the brief under the client code only.
        </p>
        <select
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          disabled={!canAssign}
          className={`${inputClass} mt-3`}
        >
          {activeTeams.length === 0 && <option value="">No studios available</option>}
          {activeTeams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.id === props.requestedTeamId ? " (requested)" : ""}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!canAssign || !activeTeams.some((team) => team.id === teamId) || busy !== null}
          onClick={() => run("assign", { teamId })}
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Spinner on={busy === "assign"} />
          {props.assignedTeamId ? "Re-assign" : "Assign"}
        </button>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-bold text-navy">2. QC & send to photographer</h2>
        <p className="mt-1 text-xs text-gray-500">
          Check the studio&apos;s delivery, then send a link you control (copy
          the files to your own Drive folder if the studio&apos;s link reveals
          their account).
        </p>
        <input
          type="url"
          value={deliveredLink}
          onChange={(e) => setDeliveredLink(e.target.value)}
          placeholder="https://drive.google.com/…"
          disabled={!canSend}
          className={`${inputClass} mt-3`}
        />
        <textarea
          value={clientNote}
          onChange={(e) => setClientNote(e.target.value)}
          rows={2}
          placeholder="Optional note to the photographer"
          disabled={!canSend}
          className={`${inputClass} mt-2`}
        />
        <button
          type="button"
          disabled={!canSend || !deliveredLink || busy !== null}
          onClick={() =>
            run("send_to_client", {
              deliveredLink,
              note: clientNote || undefined,
            })
          }
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-navy disabled:opacity-50"
        >
          <Spinner on={busy === "send_to_client"} />
          Send for approval
        </button>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-bold text-navy">Internal notes</h2>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className={`${inputClass} mt-3`}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => run("note", { note: notes })}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-navy disabled:opacity-50"
          >
            <Spinner on={busy === "note"} />
            Save notes
          </button>
          {!closed && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                if (confirm("Decline this sample request?")) {
                  run("decline", { note: notes || undefined });
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
            >
              <Spinner on={busy === "decline"} />
              Decline
            </button>
          )}
        </div>
      </section>

      {message && (
        <p
          role="status"
          className={`text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}
        >
          {message.text}
        </p>
      )}
    </aside>
  );
}
