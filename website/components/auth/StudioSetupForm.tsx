"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export function StudioSetupForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/studio-setup", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(fields)),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      window.location.replace("/signin?reset=success");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not finish studio setup. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="w-full max-w-sm space-y-4 rounded-2xl border border-ep-border bg-white p-6" onSubmit={submit}>
      <h1 className="text-2xl font-bold text-ep-navy">Activate your studio login</h1>
      <p className="text-sm text-ep-muted">Your email is verified. Enter the four-digit setup passcode from your studio invitation and choose a password.</p>
      <label className="block text-sm font-semibold">Studio setup passcode
        <input name="code" inputMode="numeric" pattern="[0-9]{4}" required maxLength={4} autoComplete="one-time-code"
          className="mt-1 block w-full rounded border border-ep-border p-2" />
      </label>
      <label className="block text-sm font-semibold">New password
        <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password"
          className="mt-1 block w-full rounded border border-ep-border p-2" />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary">{busy ? "Activating…" : "Activate studio"}</button>
      <Link href="/reset-password" className="block text-sm font-semibold text-ep-blue">Reset an existing password</Link>
    </form>
  );
}
