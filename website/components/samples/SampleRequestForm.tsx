"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Lock } from "lucide-react";
import {
  SAMPLE_SERVICES,
  SAMPLE_SERVICE_LABELS,
  WEEKLY_VOLUMES,
  WEEKLY_VOLUME_LABELS,
  type SampleService,
} from "@/lib/samples";

interface TeamOption {
  slug: string;
  name: string;
}

interface SampleRequestFormProps {
  teams: TeamOption[];
  defaultTeam: string;
}

const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "fbclid",
];

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-ep-navy focus:outline-none focus:ring-2 focus:ring-ep-teal";
const labelClass = "mb-1 block text-sm font-medium text-ep-navy";

// GTM / Meta Pixel hook: pushes a conversion event if a tag manager is present.
function trackConversion(team: string) {
  const w = window as unknown as {
    dataLayer?: Record<string, unknown>[];
    fbq?: (...args: unknown[]) => void;
  };
  w.dataLayer?.push({ event: "sample_request_submitted", sample_team: team });
  w.fbq?.("track", "Lead", { content_name: "free_sample", team });
}

export function SampleRequestForm({
  teams,
  defaultTeam,
}: SampleRequestFormProps) {
  const [team, setTeam] = useState(defaultTeam);
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [services, setServices] = useState<SampleService[]>(["hdr_blend"]);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const [trackUrl, setTrackUrl] = useState<string | null>(null);

  function toggleService(s: SampleService) {
    setServices((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!team) return setError("Choose a studio or select Help me find a team.");
    setError("");
    const fd = new FormData(e.currentTarget);
    const params = new URLSearchParams(window.location.search);
    const attribution: Record<string, string> = {};
    for (const key of ATTRIBUTION_KEYS) {
      const value = params.get(key);
      if (value) attribution[key] = value.slice(0, 200);
    }
    setState("sending");
    try {
      const res = await fetch("/api/samples/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fd.get("name"),
          email: fd.get("email"),
          businessName: fd.get("businessName") || undefined,
          phone: fd.get("phone") || undefined,
          weeklyVolume: fd.get("weeklyVolume"),
          fileLink: fd.get("fileLink"),
          services,
          styleNotes: fd.get("styleNotes") || undefined,
          team,
          attribution,
          sourcePath: window.location.pathname,
          website: fd.get("website") || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        trackUrl?: string;
      };
      if (res.status === 409) {
        setUnavailable((slugs) => [...slugs, team]);
        setTeam("");
      }
      if (!res.ok) throw new Error(json.error ?? "Something went wrong");
      setTrackUrl(json.trackUrl ?? null);
      setState("sent");
      try {
        trackConversion(team);
      } catch {
        // Conversion tracking never changes the result of a saved request.
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setState("idle");
    }
  }

  if (state === "sent") {
    const chosen = teams.find((t) => t.slug === team);
    return (
      <div className="rounded-2xl bg-ep-teal/10 p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto h-10 w-10 text-ep-teal" aria-hidden />
        <h2 className="mt-3 text-xl font-bold text-ep-navy">Sample received</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ep-muted">
          {chosen
            ? `We\u2019ve recorded ${chosen.name} as your preferred studio.`
            : "We\u2019re picking the studio that best fits your style."}{" "}
          Use your tracking link to follow the request and review the edits when they&apos;re ready.
        </p>
        {trackUrl && (
          <Link href={trackUrl} className="btn-primary mt-6 inline-flex">
            Track your sample
          </Link>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate={false}>
      {/* Studio choice */}
      <fieldset>
        <legend className={labelClass}>Which studio should edit it?</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              slug: "match",
              name: "Help me find a team",
            },
            ...teams.filter(({ slug }) => !unavailable.includes(slug)),
          ].map((t) => (
            <label
              key={t.slug}
              className={`cursor-pointer rounded-xl border p-4 text-sm transition-colors ${
                team === t.slug
                  ? "border-ep-blue bg-ep-blue/5 ring-2 ring-ep-blue/30"
                  : "border-gray-300 bg-white hover:border-ep-blue/50"
              }`}
            >
              <input
                type="radio"
                required
                disabled={state === "sending"}
                name="team"
                value={t.slug}
                checked={team === t.slug}
                onChange={() => setTeam(t.slug)}
                className="sr-only"
              />
              <span className="block font-semibold text-ep-navy">{t.name}</span>
              <span className="mt-1 block text-xs text-ep-muted">
                {t.slug === "match"
                  ? "Editheraphy picks the best fit"
                  : "Available for samples"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="sr-name" className={labelClass}>
            Your name <span className="text-ep-coral">*</span>
          </label>
          <input
            id="sr-name"
            name="name"
            required
            maxLength={120}
            autoComplete="name"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="sr-email" className={labelClass}>
            Email <span className="text-ep-coral">*</span>
          </label>
          <input
            id="sr-email"
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="sr-business" className={labelClass}>
            Business name
          </label>
          <input
            id="sr-business"
            name="businessName"
            maxLength={160}
            autoComplete="organization"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="sr-phone" className={labelClass}>
            Phone
          </label>
          <input
            id="sr-phone"
            name="phone"
            type="tel"
            maxLength={32}
            autoComplete="tel"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="sr-volume" className={labelClass}>
          Weekly volume <span className="text-ep-coral">*</span>
        </label>
        <select
          id="sr-volume"
          name="weeklyVolume"
          required
          defaultValue="50to150"
          className={inputClass}
        >
          {WEEKLY_VOLUMES.map((v) => (
            <option key={v} value={v}>
              {WEEKLY_VOLUME_LABELS[v]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="sr-link" className={labelClass}>
          Link to 3–5 RAW / bracketed photos{" "}
          <span className="text-ep-coral">*</span>
        </label>
        <input
          id="sr-link"
          name="fileLink"
          type="url"
          required
          placeholder="https://drive.google.com/drive/folders/…"
          className={inputClass}
        />
        <p className="mt-1 text-xs text-ep-muted">
          Google Drive, Dropbox or WeTransfer — set sharing to &ldquo;anyone
          with the link&rdquo;.
        </p>
      </div>

      <fieldset>
        <legend className={labelClass}>
          Edits you want to see <span className="text-ep-coral">*</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_SERVICES.map((s) => {
            const on = services.includes(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => toggleService(s)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  on
                    ? "border-ep-blue bg-ep-blue text-white"
                    : "border-gray-300 bg-white text-ep-navy hover:border-ep-blue"
                }`}
              >
                {SAMPLE_SERVICE_LABELS[s]}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="sr-notes" className={labelClass}>
          Your style (optional)
        </label>
        <textarea
          id="sr-notes"
          name="styleNotes"
          rows={3}
          maxLength={2000}
          placeholder="e.g. bright & airy, blue skies, keep window views natural, MLS 2048px"
          className={inputClass}
        />
      </div>

      {/* Honeypot */}
      <div
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 overflow-hidden"
      >
        <label htmlFor="sr-website">Website</label>
        <input
          id="sr-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {error && (
        <p
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={state === "sending" || services.length === 0}
        className="btn-primary inline-flex w-full items-center justify-center gap-2 sm:w-auto disabled:opacity-60"
      >
        {state === "sending" && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        )}
        {state === "sending" ? "Sending…" : "Get my free sample"}
      </button>

      <p className="flex items-start gap-2 text-xs text-ep-muted">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        Studios never see your name, email or business — they work from an
        anonymous client code. You only get matched after you approve their
        edit.
      </p>
    </form>
  );
}
