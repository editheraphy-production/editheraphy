"use client";

import { type FC, useEffect, useRef, useState } from "react";
import {
  CloudSun,
  Sunset,
  Upload,
  Loader2,
  Copy,
  Download,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BeforeAfter } from "@/components/admin/BeforeAfter";
import type { AiEditJob, AiEditType } from "@/types";
import {
  AI_EDIT_PRESETS,
  PRESET_LABELS,
  type AiEditPreset,
} from "@/lib/ai-edit";

interface AiEditPanelProps {
  orderId: string | null;
}

type PanelState =
  | { phase: "idle" }
  | { phase: "generating"; jobId: string; beforeSrc: string }
  | { phase: "ready"; job: AiEditJob; beforeSrc: string; afterSrc: string }
  | { phase: "failed"; message: string }
  | { phase: "accepted"; publicUrl: string };

const EDIT_TYPES: Array<{
  value: AiEditType;
  label: string;
  description: string;
  icon: typeof CloudSun;
}> = [
  {
    value: "sky_replacement",
    label: "Sky Replacement",
    description: "Swap in a clean, realistic sky",
    icon: CloudSun,
  },
  {
    value: "twilight_conversion",
    label: "Day-to-Twilight",
    description: "Convert to a warm dusk exterior shot",
    icon: Sunset,
  },
];

const DEV_PROVIDERS_ENABLED =
  process.env.NEXT_PUBLIC_AI_DEV_PROVIDERS === "true";

const ALL_PROVIDERS: Array<{
  value: "bfl" | "nvidia" | "openai_compatible";
  label: string;
}> = [
  { value: "bfl", label: "BFL (production)" },
  { value: "nvidia", label: "NVIDIA (dev only)" },
  { value: "openai_compatible", label: "OpenAI-compatible (dev)" },
];

const PROVIDERS = DEV_PROVIDERS_ENABLED
  ? ALL_PROVIDERS
  : ALL_PROVIDERS.filter((p) => p.value === "bfl");

const POLL_INTERVAL_MS = 3000;
const ACCEPTED_FILE_TYPES = "image/jpeg,image/png,image/webp";

export const AiEditPanel: FC<AiEditPanelProps> = ({ orderId }) => {
  const [state, setState] = useState<PanelState>({ phase: "idle" });
  const [file, setFile] = useState<File | null>(null);
  const [preset, setPreset] = useState<AiEditPreset>("standard");
  const [provider, setProvider] = useState<
    "bfl" | "nvidia" | "openai_compatible"
  >("bfl");
  const [auto, setAuto] = useState(false);
  const [editType, setEditType] = useState<AiEditType>("sky_replacement");
  const [promptOverride, setPromptOverride] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [notConfigured, setNotConfigured] = useState(false);
  const [copied, setCopied] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  // Clean up the polling interval and any local object URL on unmount.
  useEffect(() => {
    return () => {
      stopPolling();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const startPolling = (jobId: string, beforeSrc: string) => {
    stopPolling();
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/admin/ai-edits/${jobId}`);
        const json = await res.json();
        if (json.error || !json.data) {
          stopPolling();
          setState({
            phase: "failed",
            message:
              typeof json.error === "string"
                ? json.error
                : "Something went wrong while checking the edit status.",
          });
          return;
        }
        const job = json.data as AiEditJob;
        if (job.status === "ready") {
          stopPolling();
          setState({
            phase: "ready",
            job,
            beforeSrc,
            afterSrc: `/api/admin/ai-edits/${job.id}/preview`,
          });
        } else if (job.status === "failed") {
          stopPolling();
          setState({
            phase: "failed",
            message:
              job.error || "The AI provider couldn't complete this edit.",
          });
        }
        // status "pending"/"processing" — keep polling.
      } catch {
        stopPolling();
        setState({
          phase: "failed",
          message: "Lost connection while checking the edit status.",
        });
      }
    }, POLL_INTERVAL_MS);
  };

  const submitJob = async (fileToSubmit: File, type: AiEditType) => {
    setFormError("");
    setSubmitting(true);

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const beforeSrc = URL.createObjectURL(fileToSubmit);
    objectUrlRef.current = beforeSrc;

    const body = new FormData();
    body.append("file", fileToSubmit);
    body.append("orderId", orderId ?? "");
    body.append("editType", type);
    body.append("provider", provider);
    body.append("preset", preset);
    body.append("auto", String(auto));
    if (promptOverride.trim()) {
      body.append("promptOverride", promptOverride.trim());
    }

    try {
      const res = await fetch("/api/admin/ai-edits", {
        method: "POST",
        body,
      });

      if (res.status === 503) {
        setNotConfigured(true);
        setSubmitting(false);
        return;
      }

      const json = await res.json();
      if (json.error || !json.data) {
        setFormError(
          typeof json.error === "string"
            ? json.error
            : "Couldn't start the AI edit. Please try again.",
        );
        setSubmitting(false);
        return;
      }

      const job = json.data as AiEditJob;
      setSubmitting(false);
      if (job.status === "ready" && typeof json.previewUrl === "string") {
        setState({
          phase: "ready",
          job,
          beforeSrc,
          afterSrc: json.previewUrl,
        });
        return;
      }

      setState({ phase: "generating", jobId: job.id, beforeSrc });
      startPolling(job.id, beforeSrc);
    } catch {
      setFormError(
        "Couldn't reach the server. Check your connection and try again.",
      );
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setFormError("Choose a photo to edit first.");
      return;
    }
    await submitJob(file, editType);
  };

  const handleAccept = async () => {
    if (state.phase !== "ready") return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/ai-edits/${state.job.id}/accept`, {
        method: "POST",
      });
      const json = await res.json();
      if (json.error || !json.data) {
        setState({
          phase: "failed",
          message:
            typeof json.error === "string"
              ? json.error
              : "Couldn't accept this result. Please try again.",
        });
        setActionLoading(false);
        return;
      }
      setState({ phase: "accepted", publicUrl: json.data.publicUrl });
    } catch {
      setState({
        phase: "failed",
        message: "Couldn't reach the server while accepting this result.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDiscard = async () => {
    if (state.phase !== "ready") return;
    setActionLoading(true);
    try {
      if (state.job.output_storage_path) {
        await fetch(`/api/admin/ai-edits/${state.job.id}`, {
          method: "DELETE",
        });
      }
    } catch {
      // Best-effort — return to idle regardless so the operator isn't stuck.
    } finally {
      resetToIdle();
      setActionLoading(false);
    }
  };

  const handleRetry = async () => {
    if (state.phase !== "ready" || !file) return;
    setActionLoading(true);
    try {
      if (state.job.output_storage_path) {
        await fetch(`/api/admin/ai-edits/${state.job.id}`, {
          method: "DELETE",
        });
      }
    } catch {
      // Best-effort discard of the old job before resubmitting.
    }
    setActionLoading(false);
    await submitJob(file, editType);
  };

  const resetToIdle = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setFile(null);
    setFormError("");
    setState({ phase: "idle" });
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable — the link is still selectable/visible.
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-gray-700">AI Photo Editor</h2>
        {(state.phase === "generating" || state.phase === "ready") && (
          <span className="text-xs text-gray-400">
            Sky &amp; twilight edits
          </span>
        )}
      </div>

      <div role="status" aria-live="polite" className="sr-only">
        {state.phase === "generating" && "Generating AI edit"}
        {state.phase === "ready" && "AI edit ready for review"}
        {state.phase === "failed" && `AI edit failed: ${state.message}`}
        {state.phase === "accepted" && "AI edit accepted and published"}
      </div>

      {DEV_PROVIDERS_ENABLED && (
        <div className="mb-4 rounded-lg border border-amber/30 bg-amber/10 p-3 text-xs text-navy">
          Dev providers enabled — production uses BFL only.
        </div>
      )}

      {!DEV_PROVIDERS_ENABLED && (
        <div className="mb-4 rounded-lg border border-teal/30 bg-teal/10 p-3 text-xs text-navy">
          Production mode: BFL FLUX Kontext only. NVIDIA paths are disabled.
        </div>
      )}
      {notConfigured && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber/30 bg-amber/10 p-3 text-sm text-navy">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber" />
          <p>
            AI photo editing isn&apos;t configured for the selected provider
            yet. The form below stays available, but submissions will keep
            failing until the AI provider key is set up.
          </p>
        </div>
      )}

      {state.phase === "idle" && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="ai-edit-file"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Photo to edit <span className="text-coral">*</span>
            </label>
            <label
              htmlFor="ai-edit-file"
              className="flex items-center gap-2 w-full border border-dashed border-gray-300 rounded-lg px-3 py-3 text-sm text-gray-500 cursor-pointer hover:border-teal hover:text-teal transition-colors focus-within:ring-2 focus-within:ring-teal"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {file ? file.name : "Choose a JPEG, PNG, or WebP file…"}
              </span>
            </label>
            <input
              id="ai-edit-file"
              type="file"
              accept={ACCEPTED_FILE_TYPES}
              className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <fieldset>
            <legend className="block text-sm font-medium text-gray-700 mb-1.5">
              AI provider
            </legend>
            <div className="grid sm:grid-cols-3 gap-2">
              {PROVIDERS.map(({ value, label }) => {
                const checked = provider === value;
                return (
                  <label
                    key={value}
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm cursor-pointer transition-colors ${
                      checked
                        ? "border-teal bg-teal/5"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="provider"
                      value={value}
                      checked={checked}
                      onChange={() => setProvider(value)}
                      className="accent-teal focus-visible:ring-2 focus-visible:ring-teal"
                    />
                    <span className="font-medium text-gray-800">{label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="block text-sm font-medium text-gray-700 mb-1.5">
              Quality preset
            </legend>
            <div className="flex flex-wrap gap-2">
              {AI_EDIT_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-full border ${
                    preset === p
                      ? "border-teal bg-teal/10 text-navy"
                      : "border-gray-200 text-gray-600"
                  }`}
                >
                  {PRESET_LABELS[p]}
                </button>
              ))}
            </div>
          </fieldset>

          {provider === "nvidia" && (
            <label className="flex items-start gap-2.5 rounded-lg border border-gray-200 px-3 py-2.5 text-sm cursor-pointer hover:bg-gray-50 transition-colors">
              <input
                type="checkbox"
                checked={auto}
                onChange={(e) => setAuto(e.target.checked)}
                className="mt-0.5 accent-teal focus-visible:ring-2 focus-visible:ring-teal"
              />
              <span>
                <span className="block font-medium text-gray-800">
                  Auto — let the AI Editor decide the edit
                </span>
                <span className="block text-gray-400 text-xs">
                  The AI Editor will pick the best edit type for this photo
                  instead of using your selection below.
                </span>
              </span>
            </label>
          )}

          <fieldset
            disabled={provider === "nvidia" && auto}
            className={
              provider === "nvidia" && auto
                ? "opacity-50 cursor-not-allowed"
                : undefined
            }
          >
            <legend className="block text-sm font-medium text-gray-700 mb-1.5">
              Edit type
            </legend>
            <div className="grid sm:grid-cols-2 gap-2">
              {EDIT_TYPES.map(({ value, label, description, icon: Icon }) => {
                const checked = editType === value;
                return (
                  <label
                    key={value}
                    className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                      provider === "nvidia" && auto
                        ? "cursor-not-allowed"
                        : "cursor-pointer"
                    } ${
                      checked
                        ? "border-teal bg-teal/5"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="editType"
                      value={value}
                      checked={checked}
                      disabled={provider === "nvidia" && auto}
                      onChange={() => setEditType(value)}
                      className="mt-1 accent-teal focus-visible:ring-2 focus-visible:ring-teal"
                    />
                    <Icon
                      className={`w-4 h-4 mt-0.5 shrink-0 ${checked ? "text-teal" : "text-gray-400"}`}
                    />
                    <span>
                      <span className="block font-medium text-gray-800">
                        {label}
                      </span>
                      <span className="block text-gray-400 text-xs">
                        {description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-xs text-gray-400 hover:text-teal underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded"
            >
              {showAdvanced
                ? "Hide custom prompt"
                : "Use a custom prompt (optional)"}
            </button>
            {showAdvanced && (
              <div className="mt-2">
                <label
                  htmlFor="ai-edit-prompt"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Custom prompt
                </label>
                <textarea
                  id="ai-edit-prompt"
                  value={promptOverride}
                  onChange={(e) => setPromptOverride(e.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder="Override the default prompt for this edit…"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                />
              </div>
            )}
          </div>

          {formError && <p className="text-red-500 text-sm">{formError}</p>}

          <Button type="submit" disabled={submitting || !file}>
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting…
              </>
            ) : (
              "Generate edit"
            )}
          </Button>
        </form>
      )}

      {state.phase === "generating" && (
        <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <Loader2 className="w-6 h-6 text-teal animate-spin motion-reduce:animate-none" />
          <p className="text-sm text-gray-500">
            Generating your edit — this usually takes under a minute.
          </p>
        </div>
      )}

      {state.phase === "ready" && (
        <BeforeAfter
          beforeSrc={state.beforeSrc}
          afterSrc={state.afterSrc}
          onAccept={handleAccept}
          onDiscard={handleDiscard}
          onRetry={handleRetry}
          loading={actionLoading}
          canAccept={Boolean(state.job.output_storage_path)}
          notice={
            state.job.output_storage_path
              ? undefined
              : "Mock preview only: no provider output was stored, so this result cannot be accepted into delivery assets."
          }
        />
      )}

      {state.phase === "failed" && (
        <div className="space-y-3">
          <p className="text-red-500 text-sm">{state.message}</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={resetToIdle}
          >
            Try again
          </Button>
        </div>
      )}

      {state.phase === "accepted" && (
        <div className="space-y-3">
          <p className="text-sm text-gray-700">
            Edit accepted and published. Paste this into the Delivery link field
            below.
          </p>
          <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
            <span className="flex-1 truncate text-sm text-gray-600">
              {state.publicUrl}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(state.publicUrl)}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal hover:text-teal/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded px-1.5 py-1"
            >
              <Copy className="w-3.5 h-3.5" />
              {copied ? "Copied" : "Copy"}
            </button>
            <a
              href={state.publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded px-1.5 py-1"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </a>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={resetToIdle}>
            Edit another photo
          </Button>
        </div>
      )}
    </div>
  );
};
