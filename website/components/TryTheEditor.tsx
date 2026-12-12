"use client";

import { SAMPLE_OFFER } from "@/lib/sample-offer";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";
import { AiEditorLaunch } from "./AiEditorLaunch";
import { DemoUploadDropzone } from "./DemoUploadDropzone";
import { DemoResultSlider } from "./DemoResultSlider";
import { AI_EDIT_TYPES } from "@/lib/validations/ai-edit";
import {
  AI_EDIT_PRESETS,
  PRESET_LABELS,
  type AiEditPreset,
} from "@/lib/ai-edit";

type DemoEditType = (typeof AI_EDIT_TYPES)[number];

type DemoState =
  | { phase: "idle" }
  | { phase: "submitting" }
  | { phase: "processing"; id: string }
  | { phase: "ready"; simulated?: boolean; beforeUrl: string; afterUrl: string }
  | { phase: "error"; message: string }
  | { phase: "quota" }
  | { phase: "unavailable" };

const POLL_INTERVAL_MS = 2500;
const MAX_POLL_MS = 120_000;

export function TryTheEditor({ testMode }: { testMode: boolean }) {
  const [state, setState] = useState<DemoState>({ phase: "idle" });
  const [preset, setPreset] = useState<AiEditPreset>("standard");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollStartRef = useRef<number>(0);

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopPolling();
  }, []);

  const startPolling = (id: string) => {
    stopPolling();
    pollStartRef.current = Date.now();
    pollRef.current = setInterval(async () => {
      if (Date.now() - pollStartRef.current > MAX_POLL_MS) {
        stopPolling();
        setState({
          phase: "error",
          message: "This is taking longer than expected — please try again.",
        });
        return;
      }

      try {
        const res = await fetch(`/api/demo-edit/${id}`);
        if (!res.ok) {
          stopPolling();
          setState({
            phase: "error",
            message:
              "We lost track of your edit while checking its status. Please try again.",
          });
          return;
        }
        const json = await res.json();
        if (json.status === "ready") {
          stopPolling();
          setState({
            phase: "ready",
            beforeUrl: json.beforeUrl,
            afterUrl: json.afterUrl,
          });
        } else if (json.status === "failed") {
          stopPolling();
          setState({
            phase: "error",
            message:
              typeof json.error === "string"
                ? json.error
                : "We couldn't finish editing your photo. Please try again.",
          });
        }
        // status === "processing" — keep polling.
      } catch {
        stopPolling();
        setState({
          phase: "error",
          message:
            "We lost connection while checking your edit. Please try again.",
        });
      }
    }, POLL_INTERVAL_MS);
  };

  const handleSubmit = async (file: File, editType: DemoEditType) => {
    setState({ phase: "submitting" });

    const body = new FormData();
    body.append("file", file);
    body.append("editType", editType);
    body.append("preset", preset);

    try {
      const res = await fetch("/api/demo-edit", {
        method: "POST",
        body,
      });

      if (res.status === 429) {
        stopPolling();
        setState({ phase: "quota" });
        return;
      }
      if (res.status === 503) {
        stopPolling();
        setState({ phase: "unavailable" });
        return;
      }
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setState({
          phase: "error",
          message:
            typeof json?.error === "string"
              ? json.error
              : "We couldn't start your demo edit. Please try again.",
        });
        return;
      }

      const json = await res.json();
      if (
        json.status === "ready" &&
        typeof json.beforeUrl === "string" &&
        typeof json.afterUrl === "string"
      ) {
        setState({
          phase: "ready",
          beforeUrl: json.beforeUrl,
          afterUrl: json.afterUrl,
          simulated: json.simulated === true,
        });
        return;
      }

      setState({ phase: "processing", id: json.id });
      startPolling(json.id);
    } catch {
      setState({
        phase: "error",
        message:
          "We couldn't reach our editor. Check your connection and try again.",
      });
    }
  };

  const resetToIdle = () => {
    stopPolling();
    setState({ phase: "idle" });
  };

  return (
    <section
      id="try-the-editor"
      aria-label="AI demo and waitlist"
      className="scroll-mt-20 bg-ep-surface px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="mx-auto mb-14 max-w-[720px]">
        <ScrollReveal>
          <div style={{ textAlign: "center", marginBottom: "48px" }}>
            <p
              className="ep-label"
              style={{ justifyContent: "center", marginBottom: "16px" }}
            >
              AI photo demo
            </p>
            <h2
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "var(--type-h2)",
                fontWeight: 800,
                color: "var(--ep-navy)",
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
                marginBottom: "16px",
              }}
            >
              Try a sky or twilight edit{" "}
              <span
                style={{
                  display: "inline-block",
                  verticalAlign: "middle",
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "var(--ep-amber)",
                  background: "rgba(245, 166, 35, 0.12)",
                  borderRadius: "999px",
                  padding: "4px 10px",
                }}
              >
                {testMode ? "Test mode" : "Beta"}
              </span>
            </h2>
            <p
              style={{
                fontFamily: "var(--font-body), DM Sans, sans-serif",
                fontSize: "16px",
                color: "var(--ep-muted)",
                maxWidth: "440px",
                margin: "0 auto",
              }}
            >
              {testMode
                ? "This test uses a simulated result. It does not run an AI edit."
                : "Upload one photo to try the beta. This preview is separate from a partner studio’s sample edit. No account or payment required."}
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={1}>
          <div className="ep-card" style={{ padding: "32px" }}>
            {state.phase === "idle" && (
              <>
                <div className="flex flex-wrap gap-2 mb-4">
                  {AI_EDIT_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPreset(p)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                        preset === p
                          ? "bg-teal/20 border-teal text-navy"
                          : "border-gray-200 text-gray-500 hover:border-teal"
                      }`}
                    >
                      {PRESET_LABELS[p]}
                    </button>
                  ))}
                </div>
                <DemoUploadDropzone onSubmit={handleSubmit} disabled={false} />
                <p
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "8px",
                    marginTop: "20px",
                    marginBottom: 0,
                    fontFamily: "var(--font-body), DM Sans, sans-serif",
                    fontSize: "12px",
                    color: "var(--ep-muted)",
                    lineHeight: 1.6,
                  }}
                >
                  <ShieldCheck
                    size={14}
                    style={{
                      color: "var(--ep-muted)",
                      flexShrink: 0,
                      marginTop: "2px",
                    }}
                    aria-hidden="true"
                  />
                  Your sample photo is used only to generate this preview and
                  isn&apos;t shared or published.
                </p>
              </>
            )}

            {state.phase === "submitting" && <DemoSubmittingState />}

            {state.phase === "processing" && <DemoProcessingState />}

            {state.phase === "ready" && (
              <div style={{ display: "grid", gap: "24px" }}>
                <DemoResultSlider
                  beforeUrl={state.beforeUrl}
                  afterUrl={state.afterUrl}
                />
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "12px",
                    textAlign: "center",
                  }}
                >
                  <p
                    style={{
                      fontFamily: "var(--font-body), DM Sans, sans-serif",
                      fontSize: "14px",
                      color: "var(--ep-muted)",
                      margin: 0,
                    }}
                  >
                    {testMode || state.simulated
                      ? "Test preview only. This simulation did not run an AI edit."
                      : "This beta preview may differ from a studio’s finished edit."}
                  </p>
                  <Link href="/order" className="btn-primary">
                    Order studio editing
                    <ArrowRight size={16} />
                  </Link>
                  <SampleJourneyLink
                    href="/samples/request#request"
                    className="btn-outline"
                    style={{ fontSize: "14px" }}
                  >
                    Or request a free sample first
                  </SampleJourneyLink>
                  <button
                    type="button"
                    onClick={resetToIdle}
                    className="btn-ghost-ep"
                    style={{ marginTop: "4px" }}
                  >
                    <RotateCcw size={14} />
                    Try another photo
                  </button>
                </div>
              </div>
            )}

            {state.phase === "error" && (
              <DemoMessageState
                heading="We couldn't finish your edit"
                message={state.message}
                ctaLabel="Try again"
                onCta={resetToIdle}
              />
            )}

            {state.phase === "quota" && (
              <DemoMessageState
                heading="You've used today's free demo edits"
                message={SAMPLE_OFFER}
                ctaLabel="Request a free sample"
                ctaHref="/samples/request#request"
                showSecondaryReset
                onReset={resetToIdle}
              />
            )}

            {state.phase === "unavailable" && (
              <DemoMessageState
                heading="The beta demo is temporarily unavailable"
                message={SAMPLE_OFFER}
                ctaLabel="Request a free sample"
                ctaHref="/samples/request#request"
                showSecondaryReset
                onReset={resetToIdle}
              />
            )}
          </div>
        </ScrollReveal>
      </div>
      <AiEditorLaunch />
    </section>
  );
}

function DemoSubmittingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "12px",
        padding: "48px 16px",
        textAlign: "center",
      }}
    >
      <Loader2
        size={28}
        className="animate-spin text-teal motion-reduce:animate-none"
        aria-hidden="true"
      />
      <p
        style={{
          fontFamily: "var(--font-body), DM Sans, sans-serif",
          fontSize: "14px",
          color: "var(--ep-muted)",
          margin: 0,
        }}
      >
        Uploading your photo…
      </p>
    </div>
  );
}

function DemoProcessingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "14px",
        padding: "56px 16px",
        textAlign: "center",
      }}
    >
      <Loader2
        size={32}
        className="animate-spin text-teal motion-reduce:animate-none"
        aria-hidden="true"
      />
      <p
        style={{
          fontFamily: "var(--font-body), DM Sans, sans-serif",
          fontSize: "15px",
          fontWeight: 600,
          color: "var(--ep-navy)",
          margin: 0,
        }}
      >
        Processing your preview…
      </p>
      <p
        style={{
          fontFamily: "var(--font-body), DM Sans, sans-serif",
          fontSize: "13px",
          color: "var(--ep-muted)",
          margin: 0,
        }}
      >
        Keep this page open while we prepare your preview.
      </p>
    </div>
  );
}

interface DemoMessageStateProps {
  heading: string;
  message: string;
  ctaLabel: string;
  ctaHref?: string;
  onCta?: () => void;
  showSecondaryReset?: boolean;
  onReset?: () => void;
}

function DemoMessageState({
  heading,
  message,
  ctaLabel,
  ctaHref,
  onCta,
  showSecondaryReset,
  onReset,
}: DemoMessageStateProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "12px",
        padding: "40px 16px",
        textAlign: "center",
      }}
    >
      <h3
        style={{
          fontFamily: "var(--font-body), DM Sans, sans-serif",
          fontSize: "18px",
          fontWeight: 700,
          color: "var(--ep-navy)",
          margin: 0,
        }}
      >
        {heading}
      </h3>
      <p
        style={{
          fontFamily: "var(--font-body), DM Sans, sans-serif",
          fontSize: "14px",
          color: "var(--ep-muted)",
          maxWidth: "380px",
          margin: 0,
        }}
      >
        {message}
      </p>
      {ctaHref ? (
        <SampleJourneyLink href={ctaHref} className="btn-primary" style={{ marginTop: "8px" }}>
          {ctaLabel}
          <ArrowRight size={16} />
        </SampleJourneyLink>
      ) : (
        <button
          type="button"
          onClick={onCta}
          className="btn-primary"
          style={{ marginTop: "8px" }}
        >
          {ctaLabel}
        </button>
      )}
      {showSecondaryReset && (
        <button
          type="button"
          onClick={onReset}
          className="btn-ghost-ep"
          style={{ marginTop: "2px" }}
        >
          <RotateCcw size={14} />
          Try the demo again
        </button>
      )}
    </div>
  );
}
