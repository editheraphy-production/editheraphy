"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Armchair, CloudSun, ScanLine, Sparkles, Sun } from "lucide-react";

const features = [
  { Icon: CloudSun, title: "One-Click Sky Replacement", detail: "Swap flat skies while preserving rooflines and trees." },
  { Icon: Sun, title: "Auto-HDR Window Pull", detail: "Keep the room bright and bring the view through the glass into balance." },
  { Icon: Armchair, title: "Virtual Staging Preview", detail: "Preview furniture layouts in an empty room." },
  { Icon: ScanLine, title: "AI Object & Declutter Removal", detail: "Remove distractions so the property stays in focus." },
];

export function AiEditorLaunch() {
  const [pending, setPending] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setError("");
    setPending(true);
    try {
      const result = await fetch("/api/ai-editor/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fields.get("email"), website: fields.get("website") }),
      });
      if (!result.ok) {
        const body = await result.json().catch(() => null);
        setError(body?.error ?? "Could not save your signup. Please try again.");
        return;
      }
      setJoined(true);
    } catch {
      setError("Could not save your signup. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-slate-950 text-white shadow-xl">
      <div className="grid gap-8 bg-[radial-gradient(ellipse_at_top_left,_#1e40af_0%,_transparent_58%)] p-6 sm:p-10 lg:grid-cols-[1fr_1.05fr] lg:p-12">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-sky-300/40 bg-sky-300/10 px-4 py-2 text-sm font-bold text-sky-100">
            <Sparkles size={17} aria-hidden="true" /> Early access waitlist
          </p>
          <h2 id="ai-editor-title" className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">Editheraphy AI Editor</h2>
          <p className="mt-4 max-w-md leading-relaxed text-slate-300">Join the waitlist for updates about upcoming real estate photo editing tools.</p>
          {joined ? (
            <p role="status" className="mt-6 rounded-xl border border-emerald-300/40 bg-emerald-400/10 p-4 text-emerald-100">You’re on the early-access list.</p>
          ) : (
            <form onSubmit={join} className="mt-6 space-y-3" aria-busy={pending}>
              <label htmlFor="early-access-email" className="block text-sm font-semibold text-slate-100">Email address</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input id="early-access-email" name="email" type="email" autoComplete="email" required maxLength={254}
                  disabled={pending} placeholder="you@studio.com"
                  className="min-w-0 flex-1 rounded-xl border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none focus:border-sky-300" />
                <button disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-300 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-sky-200 disabled:opacity-60">
                  {pending ? "Joining…" : "Join waitlist"} <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="hidden" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
              <p className="text-xs text-slate-300">Receive email updates about early access and launch. <Link href="/privacy" className="underline">Privacy policy</Link></p>
              {error && <p className="text-sm text-rose-200" role="alert">{error}</p>}
            </form>
          )}
        </div>
        <ul aria-label="Upcoming AI features" className="grid gap-3 sm:grid-cols-2">
          {features.map(({ Icon, title, detail }) => (
            <li className="rounded-2xl border border-white/15 bg-white/[.06] p-5" key={title}>
              <Icon className="mb-3 text-sky-300" size={22} aria-hidden="true" />
              <h3 className="font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
