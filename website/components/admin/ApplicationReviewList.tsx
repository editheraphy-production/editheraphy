"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { safeHref } from "@/lib/safe-url";

type Application = {
  id: string;
  created_at: string;
  team_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  portfolio_link: string;
  logo_url: string | null;
  message: string | null;
  status: "pending" | "approved" | "rejected";
  reviewed_at: string | null;
  review_note: string | null;
  edi_partner_teams: { display_name: string; bio: string | null } | null;
  teamSizeLabel: string;
  experienceLabel: string;
};

const STATUS_STYLE: Record<Application["status"], string> = {
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
};

export function ApplicationReviewList({
  applications,
}: {
  applications: Application[];
}) {
  const [receipt, setReceipt] = useState<{ name: string; code: string; invitationSent: boolean } | null>(null);
  return (
    <div className="space-y-4">
      {receipt && (
        <div role="status" aria-label="Studio setup passcode" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
          <p className="font-semibold">{receipt.name}</p>
          <p>One-time studio setup passcode <strong className="ml-2 font-mono text-lg tracking-widest">{receipt.code}</strong></p>
          <p>Expires in 24 hours. {receipt.invitationSent ? "Invitation sent." : "Email delivery failed. You can resend from the Approved tab."}</p>
          <button type="button" onClick={() => setReceipt(null)} className="mt-2 text-sm font-semibold underline">Dismiss passcode</button>
        </div>
      )}
      {applications.length === 0 && <p className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-600">No applications on this page.</p>}
      {applications.map((application) => (
        <ApplicationCard key={application.id} application={application} onPasscode={(code, invitationSent) =>
          setReceipt({ name: application.team_name, code, invitationSent })} />
      ))}
    </div>
  );
}

type ReviewAction = "approve" | "reject" | "reply" | "invite" | "profile";

function ApplicationCard({ application, onPasscode }: {
  application: Application; onPasscode: (code: string, invitationSent: boolean) => void;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<ReviewAction | null>(null);
  const [displayName, setDisplayName] = useState(application.edi_partner_teams?.display_name ?? application.team_name);
  const [bio, setBio] = useState(application.edi_partner_teams?.bio ?? "");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [passcode, setPasscode] = useState("");

  const isPending = application.status === "pending" && !passcode;
  const portfolioHref = safeHref(application.portfolio_link);

  async function review(action: ReviewAction) {
    setBusy(action);
    setError("");

    setFeedback("");
    try {
      const res = await fetch(`/api/admin/applications/${application.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "profile" ? { action, displayName, bio } : { action, note: note.trim() || undefined }),
      });
      if (res.status === 401) { window.location.assign("/admin/login"); return; }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "That didn't work. Try again.");
        return;
      }

      setNote("");
      if (typeof body.setupPasscode === "string") {
        setPasscode(body.setupPasscode);
        onPasscode(body.setupPasscode, Boolean(body.invitationSent));
      }
      if (action === "reply" || action === "invite") {
        setFeedback(action === "invite" ? body.invitationSent ? "Studio invitation sent." : "New passcode saved. Invitation email delivery failed." : "Email sent to the applicant.");
      } else if (action === "profile") {
        setFeedback("Studio profile updated.");
        router.refresh();
      } else {
        setFeedback(action === "approve" && !body.invitationSent
          ? "Approved and published. Email delivery failed. Resend from the Approved tab."
          : action === "approve" ? "Approved and published to Editing Teams." : "Decision saved.");
        // Keep the one-time setup passcode visible after approval.
        if (action !== "approve") router.refresh();
      }
    } catch {
      setError("Could not complete the action. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold text-navy">{application.team_name}</h2>
          <p className="mt-0.5 text-sm text-gray-500">
            {application.contact_name} · {application.email}
            {application.phone ? ` · ${application.phone}` : ""}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[passcode ? "approved" : application.status]}`}
        >
          {passcode ? "approved" : application.status}
        </span>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div className="flex gap-2">
          <dt className="text-gray-500">Team size</dt>
          <dd className="font-medium text-navy">{application.teamSizeLabel}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-gray-500">Experience</dt>
          <dd className="font-medium text-navy">
            {application.experienceLabel}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-gray-500">Applied</dt>
          <dd className="font-medium text-navy">
            {new Date(application.created_at).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-gray-500">Portfolio</dt>
          <dd className="min-w-0">
            {/* Never render an unvalidated scheme here. Applications are
                submitted through a public form, and this queue exists to be
                clicked by the operator — the highest-privilege user — so a
                javascript: link would run attacker code on our origin in their
                session. Rows predating the schema guard are covered too. */}
            {portfolioHref ? (
              <a
                href={portfolioHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
              >
                Open
                <ExternalLink size={12} />
              </a>
            ) : (
              <span
                className="break-all text-gray-500"
                title="Not a valid http(s) link — shown as text"
              >
                {application.portfolio_link}
              </span>
            )}
          </dd>
        </div>
      </dl>

      {application.logo_url && <Image unoptimized src={application.logo_url} alt="" width={64} height={64} className="size-16 rounded-lg object-contain" />}
      {application.message && (
        <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
          {application.message}
        </p>
      )}

      {application.review_note && !isPending && (
        <p className="mt-4 text-sm text-gray-500">
          <span className="font-medium text-navy">Note:</span>{" "}
          {application.review_note}
        </p>
      )}

      <div className="mt-5 border-t border-gray-100 pt-4">
        <label
          htmlFor={`note-${application.id}`}
          className="mb-1 block text-xs font-semibold text-gray-600"
        >
          Feedback or decision note
        </label>
        <textarea
          id={`note-${application.id}`}
          rows={3}
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Share feedback or ask for specific portfolio examples."
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />

        <p className="mt-1 text-xs text-gray-500">
          Send feedback emails the applicant. Approve and Reject save the text as a decision note.
        </p>
        {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
        {feedback && <p role="status" className="mt-2 text-sm text-gray-700">{feedback}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => review("reply")}
            disabled={busy !== null || !note.trim()}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {busy === "reply" ? "Sending…" : "Send feedback"}
          </button>
          {isPending && (
            <>
              <button
                type="button"
                onClick={() => review("approve")}
                disabled={busy !== null}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {busy === "approve" ? "Approving…" : "Approve"}
              </button>
              <button
                type="button"
                onClick={() => review("reject")}
                disabled={busy !== null}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                {busy === "reject" ? "Rejecting…" : "Reject"}
              </button>
            </>
          )}
        </div>
      </div>
      {application.status === "approved" && application.edi_partner_teams && (
        <form className="mt-5 space-y-3 border-t pt-4" onSubmit={(event) => {
          event.preventDefault();
          void review("profile");
        }}>
          <label className="block text-sm font-semibold">
            Studio display name
            <input className="mt-1 block w-full rounded border p-2 font-normal" required minLength={2}
              maxLength={100} value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            Studio bio
            <textarea className="mt-1 block w-full rounded border p-2 font-normal"
              maxLength={1000} value={bio} onChange={(event) => setBio(event.target.value)} />
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="rounded border px-3 py-2 text-sm font-semibold" disabled={!!busy}>Save studio profile</button>
            <button type="button" className="rounded border px-3 py-2 text-sm font-semibold"
              disabled={!!busy} onClick={() => void review("invite")}>Resend studio invitation</button>
          </div>
        </form>
      )}
    </article>
  );
}
