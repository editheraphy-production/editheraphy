"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function PhotographerJoinForm({
  defaultName,
}: {
  defaultName?: string;
}) {
  const router = useRouter();
  const [businessName, setBusinessName] = useState(defaultName ?? "");
  const [status, setStatus] = useState<"idle" | "loading">("idle");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setError("");

    try {
      const res = await fetch("/api/join/photographer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessName: businessName.trim() }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "That didn't work. Try again.");
        return;
      }
      router.replace(body.redirectTo ?? "/client-portal");
      router.refresh();
    } catch {
      setError("Couldn't finish setting up your account. Please try again.");
    } finally {
      setStatus("idle");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="businessName"
          className="mb-1 block text-xs font-semibold text-ep-navy"
        >
          Studio or business name
        </label>
        <input
          id="businessName"
          type="text"
          required
          minLength={2}
          maxLength={120}
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder="e.g. Allen Hall Photography"
          className="w-full rounded-lg border border-ep-border px-3 py-2.5 text-sm text-ep-navy focus:border-ep-blue focus:outline-none"
          autoFocus
        />
        <p className="mt-1.5 text-xs text-ep-muted">
          This is how your shoots are labelled for the editing team.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading" || businessName.trim().length < 2}
        className="w-full rounded-lg bg-ep-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ep-blue-hover disabled:opacity-60"
      >
        {status === "loading" ? "Setting up…" : "Open my portal"}
      </button>
    </form>
  );
}
