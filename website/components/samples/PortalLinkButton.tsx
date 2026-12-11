"use client";

import { useState } from "react";
import { Loader2, Mail } from "lucide-react";

export function PortalLinkButton({ token }: { token: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function send() {
    setState("sending");
    setError("");
    try {
      const res = await fetch(`/api/samples/${token}/login-link`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Could not send the link");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the link");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <p className="text-sm text-ep-teal" role="status">
        Sent — check your inbox for a one-click sign-in link.
      </p>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={send}
        disabled={state === "sending"}
        className="btn-outline inline-flex items-center gap-2 disabled:opacity-60"
      >
        {state === "sending" ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Mail className="h-4 w-4" aria-hidden />
        )}
        Email me a sign-in link
      </button>
      {error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
