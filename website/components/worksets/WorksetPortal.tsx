"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";
import { safeHref } from "@/lib/safe-url";
import { calculateOrderTotal, formatCents, SERVICE_LABELS, SERVICE_PRICES_CENTS, SERVICE_UNITS } from "@/lib/pricing";
import { SERVICE_TYPES } from "@/lib/validations/order";
import { WORKSET_IMAGE_BUCKET, WORKSET_IMAGE_LIMIT_BYTES, WORKSET_IMAGE_TYPES, WORKSET_PHOTO_LIMIT, type WorksetActor, type WorksetActivity, type WorksetStatus } from "@/lib/worksets/contracts";
import { useOrderStore } from "@/store/orderStore";

const input = "w-full rounded-lg border border-ep-border bg-white px-3 py-2 text-sm text-ep-navy";
const panel = "rounded-2xl border border-ep-border bg-white p-4 sm:p-6";
const statuses: Record<WorksetStatus, string> = {
  received: "Received", editing: "Editing", quality_check: "Quality check", preview_ready: "Preview ready", cancelled: "Cancelled",
};

type Row = {
  id: string;
  title: string;
  ownerId?: string;
  ownerEmail?: string;
  teamId: string | null;
  status: WorksetStatus;
  paymentStatus?: "unpaid" | "paid" | "invoiced";
  billingMode?: "preview" | "invoice";
  totalCents?: number;
  createdAt: string;
  dueAt: string | null;
  items: { serviceType: (typeof SERVICE_TYPES)[number]; quantity: number }[];
  fileLink: string;
  notes: string;
  customerRevisions: number;
  priorPreviews: { revision: number; assets: { id: string }[] }[];
  invoiceId?: string | null;
  paidAt?: string | null;
  activity: WorksetActivity[];
  assets: { id: string }[];
  canDownload: boolean;
};
type Invoice = {
  id: string; number: number; total_cents: number; due_on: string; paid_at: string | null;
  edi_worksets: { id: string; title: string; total_cents: number }[];
};
type Queue = {
  rows: Row[]; invoices: Invoice[]; teams: { id: string; display_name: string }[];
  hasMore: boolean; style: string | null; teamName: string | null; invoiceEnabled: boolean;
};

function formatTime(value: string, studio = false) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium", timeStyle: "short", ...(studio ? { timeZone: "Asia/Kolkata" } : {}),
  }).format(new Date(value)) + (studio ? " IST" : "");
}

async function readResponse(response: Response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? "Could not load worksets.");
  return body;
}

async function post(url: string, data: object) {
  return readResponse(await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  }));
}

function WorksetForm({ queue, endpoint, onCreated }: { queue: Queue; endpoint: string; onCreated: (id: string) => void }) {
  const draft = useOrderStore();
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [notes, setNotes] = useState<string | null>(null);
  const [selected, setSelected] = useState<Partial<Record<Row["items"][number]["serviceType"], number>>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const items = SERVICE_TYPES.flatMap((serviceType) => {
    const quantity = selected[serviceType];
    return quantity && serviceType !== "video_walkthrough" ? [{ serviceType, quantity }] : [];
  });
  const { totalCents } = calculateOrderTotal(items, false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    submitting.current = true;
    setBusy(true);
    try {
      const result = await post(endpoint, { title, fileLink: link, specialNotes: notes ?? queue.style ?? "", items });
      onCreated(result.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit the workset.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${panel} space-y-4`}>
      <h2 className="text-xl font-bold text-ep-navy">New photo workset</h2>
      <p className="text-sm text-ep-muted">
        {queue.invoiceEnabled ? "Your approved account is billed by invoice." : `Review watermarked edits before paying. Start with up to ${WORKSET_PHOTO_LIMIT} photo edits and one open unpaid workset.`}
      </p>
      {draft.items.some((item) => item.serviceType !== "video_walkthrough") && (
        <Button type="button" variant="ghost" size="sm" onClick={() => {
          setSelected(Object.fromEntries(draft.items.filter((item) => item.serviceType !== "video_walkthrough").map((item) => [item.serviceType, item.quantity])));
          setLink(draft.fileLink);
          if (draft.specialNotes) setNotes(draft.specialNotes);
        }}>Use photo services from my order draft</Button>
      )}
      <label className="block text-sm font-semibold">Workset name<input className={input} required minLength={2} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label className="block text-sm font-semibold">Google Drive or Dropbox link<input className={input} required type="url" value={link} onChange={(e) => setLink(e.target.value)} /></label>
      <label className="block text-sm font-semibold">Editing instructions<textarea className={input} rows={3} maxLength={500} value={notes ?? queue.style ?? ""} onChange={(e) => setNotes(e.target.value)} /></label>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Services and quantities</legend>
        {SERVICE_TYPES.filter((serviceType) => serviceType !== "video_walkthrough").map((serviceType) => (
          <label className="flex items-center justify-between gap-3 text-sm" key={serviceType}>
            <span>{SERVICE_LABELS[serviceType]} <span className="block text-xs text-ep-muted">{formatCents(SERVICE_PRICES_CENTS[serviceType])} {SERVICE_UNITS[serviceType]}</span></span>
            <input type="number" min={0} max={queue.invoiceEnabled ? 500 : WORKSET_PHOTO_LIMIT} aria-label={`${SERVICE_LABELS[serviceType]} quantity`}
              value={selected[serviceType] || ""} placeholder="0" onChange={(e) => setSelected({ ...selected, [serviceType]: Number(e.target.value) })}
              className={`${input} w-20`} />
          </label>
        ))}
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ep-border pt-3">
        <strong>Quoted total {formatCents(totalCents)} USD</strong>
        <Button disabled={busy || items.length === 0}>{busy ? "Submitting…" : "Submit for editing"}</Button>
      </div>
    </form>
  );
}

function WorksetDetails({
  row, role, endpoint, teams, onChange,
}: {
  row: Row; role: WorksetActor; endpoint: string; teams: Queue["teams"]; onChange: () => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState("");
  const [qcNote, setQcNote] = useState("");
  const [team, setTeam] = useState(row.teamId ?? "");
  const [when, setWhen] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const inFlight = useRef(false);
  const staff = role !== "photographer";
  const admin = role === "admin";
  const source = safeHref(row.fileLink);
  const key = `${endpoint}?id=${row.id}`;

  async function run(task: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await task();
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the workset.");
      onChange();
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function act(data: object) {
    return run(async () => {
      const response = await post(key, data);
      if (response.url) window.location.assign(response.url);
    });
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (files.some((file) => !WORKSET_IMAGE_TYPES.some((type) => type === file.type) || file.size > WORKSET_IMAGE_LIMIT_BYTES)) {
      setError("Choose JPEG, PNG or WebP photos under 25 MB each.");
      return;
    }
    const form = event.currentTarget;
    await run(async () => {
      for (const file of files) {
        const intent = await post(key, { action: "upload", mediaType: file.type });
        const stored = await supabase.storage.from(WORKSET_IMAGE_BUCKET).uploadToSignedUrl(intent.path, intent.token, file, { contentType: file.type });
        if (stored.error) throw stored.error;
        await post(key, { action: "prepare", fileId: intent.fileId, revision: intent.revision, mediaType: file.type });
        setFiles((remaining) => remaining.filter((item) => item !== file));
      }
      form.reset();
    });
  }

  return (
    <section className={`${panel} space-y-5`} aria-label="Selected workset">
      <div>
        <h2 className="break-words text-2xl font-bold text-ep-navy">{row.title}</h2>
        <p className="mt-1 text-sm text-ep-muted">{row.canDownload ? "Ready to download" : statuses[row.status]}
          {row.totalCents !== undefined && ` · ${formatCents(row.totalCents)} USD`}</p>
        {row.dueAt && <p className="mt-1 text-sm">Due {formatTime(row.dueAt, staff)}</p>}
        {admin && row.ownerEmail && <p className="mt-1 text-sm">{row.ownerEmail}</p>}
      </div>

      <div className="space-y-2 text-sm">
        <p>{row.items.map((item) => `${item.quantity} × ${SERVICE_LABELS[item.serviceType]}`).join(" · ")}</p>
        {source && <a href={source} target="_blank" rel="noreferrer" className="font-semibold text-ep-blue">Open source folder</a>}
        {row.notes && <p className="whitespace-pre-wrap break-words text-ep-muted">{row.notes}</p>}
      </div>

      {row.invoiceId && <p className="text-sm">Included in an invoice below.</p>}
      {row.paidAt && <p className="text-sm">Paid {formatTime(row.paidAt)}. {row.totalCents !== undefined && formatCents(row.totalCents) + " USD."}</p>}

      {admin && row.status === "received" && (
        <form className="space-y-2 border-t border-ep-border pt-3" onSubmit={(event) => {
          event.preventDefault();
          void act({ action: "assign", teamId: team, dueAt: when ? new Date(when + ":00+05:30").toISOString() : undefined });
        }}>
          <label className="block text-sm font-semibold">Assigned studio
            <select className={input} value={team} onChange={(event) => setTeam(event.target.value)} required>
              <option value="">Select a studio</option>
              {teams.map((option) => <option key={option.id} value={option.id}>{option.display_name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Delivery deadline (IST)<input className={input} type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} /></label>
          <Button disabled={busy}>Save assignment</Button>
        </form>
      )}

      {staff && row.teamId && row.status === "received" && <Button disabled={busy} onClick={() => act({ action: "start" })}>Start editing</Button>}
      {staff && row.status === "editing" && (
        <div className="space-y-3 border-t border-ep-border pt-3">
          <form onSubmit={upload} className="flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 text-sm font-semibold">Finished photos
              <input className={input} type="file" accept={WORKSET_IMAGE_TYPES.join(",")} multiple disabled={busy}
                onChange={(event) => setFiles(Array.from(event.target.files ?? []))} />
            </label>
            <Button disabled={busy || files.length === 0}>{busy ? "Working…" : "Upload and watermark"}</Button>
          </form>
          <Button disabled={busy || !row.assets.length} onClick={() => act({ action: "submit" })}>Send to quality check</Button>
        </div>
      )}

      {!!row.assets.length && (
        <div>
          <h3 className="mb-2 font-semibold">Watermarked previews</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {row.assets.map(({ id }, index) => (
              <div key={id} className="min-w-0">
                <a href={`${key}&asset=${id}`} target="_blank" rel="noreferrer" aria-label={`Open watermarked preview ${index + 1}`}>
                  {/* Authenticated previews use a short-lived redirect. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${key}&asset=${id}`} alt={`Watermarked preview ${index + 1}`} loading="lazy" className="aspect-[4/3] w-full rounded-lg bg-ep-surface object-contain" />
                </a>
                {row.canDownload && <a href={`${key}&asset=${id}&download=true`} className="mt-1 inline-block text-sm font-semibold text-ep-blue">Download photo {index + 1}</a>}
              </div>
            ))}
          </div>
        </div>
      )}

      {!!row.priorPreviews.length && (
        <details className="rounded-lg border border-ep-border p-3 text-sm">
          <summary className="cursor-pointer font-semibold">Previous preview versions</summary>
          {row.priorPreviews.map((version) => (
            <div key={version.revision} className="mt-2 flex flex-wrap gap-3">
              <strong>Version {version.revision + 1}</strong>
              {version.assets.map(({ id }, index) => (
                <a key={id} href={`${key}&asset=${id}`} target="_blank" rel="noreferrer" className="text-ep-blue hover:underline">
                  Preview {index + 1}
                </a>
              ))}
            </div>
          ))}
        </details>
      )}
      {admin && row.status === "quality_check" && (
        <div className="space-y-3">
          <Button disabled={busy} onClick={() => act({ action: "publish" })}>Approve and publish</Button>
          <form className="space-y-2" onSubmit={(event) => {
            event.preventDefault();
            void run(async () => { await post(key, { action: "return_qc", text: qcNote }); setQcNote(""); });
          }}>
            <label className="block text-sm font-semibold">Quality check feedback
              <textarea className={input} rows={2} maxLength={1000} required value={qcNote} onChange={(event) => setQcNote(event.target.value)} />
            </label>
            <Button variant="ghost" disabled={busy}>Return to studio</Button>
          </form>
        </div>
      )}
      {!staff && row.status === "preview_ready" && !row.canDownload && (
        <Button disabled={busy} onClick={() => act({ action: "checkout" })}>Pay {formatCents(row.totalCents ?? 0)} and download</Button>
      )}
      {!staff && row.status === "preview_ready" && row.customerRevisions === 0 && row.paymentStatus === "unpaid" && (
        <form className="space-y-2" onSubmit={(event) => {
          event.preventDefault();
          void run(async () => { await post(key, { action: "revise", text: revision }); setRevision(""); });
        }}>
          <label className="block text-sm font-semibold">What needs to change?
            <textarea className={input} rows={2} maxLength={1000} required value={revision} onChange={(event) => setRevision(event.target.value)} />
          </label>
          <Button variant="ghost" disabled={busy}>Request a revision</Button>
        </form>
      )}

      <div className="space-y-2 border-t border-ep-border pt-4">
        <h3 className="font-semibold">Workset activity</h3>
        <ol className="space-y-2 text-sm">
          {row.activity.map((entry, index) => (
            <li key={index} className="rounded-lg bg-ep-surface p-2.5">
              <div className="flex flex-wrap justify-between gap-1">
                <strong>{entry.actor === "system" ? "Editheraphy" : entry.actor === "admin" ? "Editheraphy operator" : entry.actor === "editor" ? "Studio" : "Photographer"} · {entry.event}</strong>
                <time dateTime={entry.at} className="text-ep-muted">{formatTime(entry.at, staff)}</time>
              </div>
              {entry.text && <p className="whitespace-pre-wrap break-words">{entry.text}</p>}
            </li>
          ))}
        </ol>
        {row.status !== "cancelled" && (
          <form className="space-y-2" onSubmit={(event) => {
            event.preventDefault();
            void run(async () => { await post(key, { action: "message", text: message }); setMessage(""); });
          }}>
            <label className="block text-sm font-semibold">Workset message
              <textarea className={input} rows={2} maxLength={1000} required value={message} onChange={(event) => setMessage(event.target.value)} />
            </label>
            <Button variant="ghost" disabled={busy}>Send message</Button>
          </form>
        )}
      </div>
      {row.status === "received" && role !== "editor" && <Button variant="ghost" disabled={busy} onClick={() => act({ action: "cancel" })}>Cancel workset</Button>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </section>
  );
}

function InvoicePanel({ queue, endpoint, admin, onChange }: { queue: Queue; endpoint: string; admin: boolean; onChange: () => void }) {
  const [ownerId, setOwnerId] = useState("");
  const [termsDays, setTermsDays] = useState(14);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const clients = new Map(queue.rows.flatMap((row) => row.ownerId && row.ownerEmail ? [[row.ownerId, row.ownerEmail] as const] : []));
  const billable = queue.rows.filter((row) => row.ownerId === ownerId && row.billingMode === "invoice" && row.status === "preview_ready" && row.paymentStatus === "unpaid");

  async function action(body: object, success: string) {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      await post(`${endpoint}?billing=1`, body);
      setSelected([]);
      setFeedback(success);
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update invoices.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${panel} space-y-3`} aria-labelledby="workset-invoices">
      <h2 id="workset-invoices" className="text-xl font-bold">Workset invoices</h2>
      {admin && (
        <div className="space-y-3 rounded-xl bg-ep-surface p-3">
          <label className="block text-sm font-semibold">Photographer
            <select className={input} value={ownerId} onChange={(event) => { setOwnerId(event.target.value); setSelected([]); }}>
              <option value="">Select photographer from the queue</option>
              {[...clients].map(([id, email]) => <option key={id} value={id}>{email}</option>)}
            </select>
          </label>
          {ownerId && (
            <>
              <form className="space-y-2" onSubmit={(event) => {
                event.preventDefault();
                void action({ action: "enable_invoice", ownerId, termsDays }, "Invoice terms saved for future worksets.");
              }}>
                <label className="block text-sm">Payment terms in days
                  <input className={input} type="number" min={1} max={90} required value={termsDays} onChange={(event) => setTermsDays(Number(event.target.value))} />
                </label>
                <Button variant="ghost" size="sm" disabled={busy}>Approve invoice terms for future worksets</Button>
              </form>
              {!!billable.length && (
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold">Ready to invoice</legend>
                  {billable.map((row) => (
                    <label key={row.id} className="flex gap-2 text-sm">
                      <input type="checkbox" checked={selected.includes(row.id)}
                        onChange={(event) => setSelected((ids) => event.target.checked ? [...ids, row.id] : ids.filter((id) => id !== row.id))} />
                      {row.title} · {formatCents(row.totalCents ?? 0)}
                    </label>
                  ))}
                  <Button size="sm" disabled={busy || !selected.length}
                    onClick={() => action({ action: "issue_invoice", ownerId, ids: selected }, "Invoice issued.")}>Issue invoice</Button>
                </fieldset>
              )}
            </>
          )}
        </div>
      )}
      {queue.invoices.length === 0 && <p className="text-sm text-ep-muted">No invoices yet.</p>}
      {queue.invoices.map((invoice) => (
        <article key={invoice.id} className="space-y-2 rounded-xl border border-ep-border p-3 text-sm">
          <h3 className="font-semibold">Invoice #{invoice.number}</h3>
          <p>Due {invoice.due_on} · Total {formatCents(invoice.total_cents)} USD · Balance {formatCents(invoice.paid_at ? 0 : invoice.total_cents)} USD</p>
          <ul>{invoice.edi_worksets.map((row) => <li key={row.id}>{row.title} · {formatCents(row.total_cents)}</li>)}</ul>
          {admin && !invoice.paid_at && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => {
              if (window.confirm("Confirm this invoice was paid outside Editheraphy before recording the payment.")) {
                void action({ action: "settle_invoice", invoiceId: invoice.id }, "Invoice marked paid.");
              }
            }}>Record external payment</Button>
          )}
        </article>
      ))}
      {feedback && <p role="status" className="text-sm text-ep-teal">{feedback}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </section>
  );
}

export function WorksetPortal({
  role, id, paymentReturn, newWorkset, filterQuery = "",
}: { role: WorksetActor; id?: string; paymentReturn?: boolean; newWorkset?: boolean; filterQuery?: string }) {
  const router = useRouter();
  const admin = role === "admin";
  const endpoint = admin ? "/api/admin/worksets" : "/api/worksets";
  const href = admin ? "/admin/worksets" : "/worksets";
  const [queue, setQueue] = useState<Queue | null>(null);
  const [row, setRow] = useState<Row | null>(null);
  const [visibleForm, setVisibleForm] = useState(Boolean(newWorkset));
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [page, setPage] = useState(1);
  const onChange = () => setRefresh((value) => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, cache: "no-store" } as const;
    async function load() {
      setError("");
      setDetailError("");
      const data = await readResponse(await fetch(`${endpoint}?page=${page}&${filterQuery}`, options));
      if (controller.signal.aborted) return;
      setQueue(data);
      if (!id) {
        setRow(null);
        return;
      }
      try {
        const detail = await readResponse(await fetch(`${endpoint}?id=${encodeURIComponent(id)}${paymentReturn ? "&payment=return" : ""}`, options));
        if (!controller.signal.aborted) setRow(detail);
      } catch (err) {
        if (!controller.signal.aborted) setDetailError(err instanceof Error ? err.message : "Could not load the workset.");
      }
    }
    load().catch((err) => { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Could not load worksets."); });
    return () => controller.abort();
  }, [endpoint, id, page, refresh, paymentReturn, filterQuery]);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ep-navy">{role === "editor" ? "Studio worksets" : "Worksets"}</h1>
          {queue?.teamName && <p className="text-sm text-ep-muted">Your studio · {queue.teamName}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onChange}>Refresh</Button>
          {role === "photographer" && <Button size="sm" onClick={() => setVisibleForm(!visibleForm)}>{visibleForm ? "Close form" : "New workset"}</Button>}
        </div>
      </header>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!queue && !error && <p role="status" className="text-sm text-ep-muted">Loading worksets…</p>}
      {queue && (
        <>
          {visibleForm && role === "photographer" && (
            <WorksetForm queue={queue} endpoint={endpoint} onCreated={(createdId) => {
              setVisibleForm(false);
              router.push(`${href}?id=${createdId}`);
            }} />
          )}
          <section className={panel} aria-labelledby="workset-list">
            <h2 id="workset-list" className="mb-2 text-lg font-semibold">Recent worksets</h2>
            {queue.rows.length === 0 && <p className="text-sm text-ep-muted">No worksets on this page.</p>}
            <ul className="divide-y divide-ep-border">
              {queue.rows.map((workset) => {
                const latestMessage = workset.activity.findLast((entry) => entry.event === "Message");
                return (
                  <li key={workset.id}>
                    <Link href={`${href}?id=${workset.id}&${filterQuery}`} className="flex flex-wrap items-start justify-between gap-2 rounded-lg px-2 py-3 text-sm hover:bg-ep-surface">
                      <span className="min-w-0">
                        <strong className="break-words text-ep-navy">{workset.title}</strong>
                        {workset.ownerEmail && <span className="ml-2 text-ep-muted">{workset.ownerEmail}</span>}
                        {latestMessage?.text && <span className="block max-w-md truncate text-ep-muted">{latestMessage.text}</span>}
                      </span>
                      <span className="text-ep-muted">{workset.canDownload ? "Ready to download" : statuses[workset.status]}
                        {workset.dueAt && <span className="block text-xs">Due {formatTime(workset.dueAt, role !== "photographer")}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {(page > 1 || queue.hasMore) && <div className="mt-3 flex gap-2">
              <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous page</Button>
              <Button size="sm" variant="ghost" disabled={!queue.hasMore} onClick={() => setPage(page + 1)}>Next page</Button>
            </div>}
          </section>
          {detailError && <p role="alert" className="text-sm text-red-700">{detailError}</p>}
          {row && row.id === id && !detailError && <WorksetDetails key={row.id} row={row} role={role} endpoint={endpoint} teams={queue.teams} onChange={onChange} />}
          {role !== "editor" && <InvoicePanel queue={queue} endpoint={endpoint} admin={admin} onChange={onChange} />}
        </>
      )}
    </div>
  );
}
