"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

type Mode = "signup" | "verify" | "recovery";

const MIN_PASSWORD_LENGTH = 8;
const inputClass = "w-full rounded-lg border border-ep-border px-3 py-2.5 text-sm text-ep-navy focus:border-ep-blue focus:outline-none";
const labelClass = "mb-1 block text-xs font-semibold text-ep-navy";
const linkClass = "font-semibold text-ep-blue hover:underline";

const headings: Record<Mode, string> = {
  signup: "Create an account with email",
  verify: "Verify your email",
  recovery: "Reset your password",
};

export function EmailAccountForm({ mode }: { mode: Mode }) {
  const emailInput = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [enteringCode, setEnteringCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const recovery = mode === "recovery";

  async function requestCode() {
    const address = email.trim();
    if (recovery) return supabase.auth.resetPasswordForEmail(address);
    return supabase.auth.resend({ type: "signup", email: address });
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch {
      setError("We couldn't complete your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function sendCode() {
    const { error } = await requestCode();
    if (error && error.status !== 404) {
      setError(error.status === 429
        ? "Please wait a minute before requesting another code."
        : "We couldn't send a code right now. Please try again.");
      return;
    }
    setEnteringCode(true);
    setMessage(
      recovery
        ? "If an account exists for this email, a reset code is on its way."
        : "If this email is awaiting verification, a code is on its way.",
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      if (!enteringCode && mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) {
          setError(error.code === "weak_password"
            ? "Choose a stronger password."
            : error.status === 429
              ? "Please wait a minute before trying again."
              : "We couldn't create this account. If you already registered, sign in or verify your email.");
          return;
        }
        if (data.session) {
          window.location.assign("/join/photographer");
          return;
        }
        setPassword("");
        setEnteringCode(true);
        setMessage("If this address needs verification, check your inbox for a code. Already verified? Sign in instead.");
        return;
      }

      if (!enteringCode) {
        await sendCode();
        return;
      }

      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: recovery ? "recovery" : "email",
      });
      if (error) {
        setError("That code is invalid or expired. Check it or request a new one.");
        return;
      }
      if (!recovery) {
        window.location.assign("/join/photographer");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({ password });
      const { error: signOutError } = await supabase.auth.signOut({
        scope: updateError ? "local" : "global",
      });
      setCode("");
      setPassword("");
      if (signOutError) {
        setError("We couldn't end your recovery session. Please sign out before continuing.");
        return;
      }
      if (updateError) {
        setError("Your password was not changed. Request a new code and choose a different password.");
        return;
      }
      window.location.replace("/signin?reset=success");
    });
  }

  function changeEmail() {
    setEnteringCode(false);
    setCode("");
    setPassword("");
    setError("");
    setMessage("");
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-ep-border bg-white p-8 shadow-sm">
      <h2 className="text-2xl font-bold text-ep-navy">{headings[mode]}</h2>
      <form className="mt-5 space-y-4" onSubmit={submit}>
        <div>
          <label htmlFor="account-email" className={labelClass}>Email</label>
          <input id="account-email" ref={emailInput} className={inputClass} type="email" autoComplete="email"
            required value={email} disabled={busy}
            onChange={(event) => {
              setEmail(event.target.value);
              setCode("");
              setError("");
              setMessage("");
            }} />
        </div>

        {enteringCode && (
          <div>
            <label htmlFor="account-code" className={labelClass}>
              {recovery ? "Reset code" : "Verification code"}
            </label>
            <input id="account-code" className={inputClass} inputMode="numeric"
              autoComplete="one-time-code" required pattern="[0-9]{6,10}"
              value={code} disabled={busy} onChange={(event) => setCode(event.target.value)} />
          </div>
        )}

        {((mode === "signup" && !enteringCode) || (recovery && enteringCode)) && (
          <div>
            <label htmlFor="account-password" className={labelClass}>
              {recovery ? "New password" : "Password"}
            </label>
            <input id="account-password" className={inputClass} type="password"
              required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password"
              aria-describedby="account-password-length" value={password} disabled={busy}
              onChange={(event) => setPassword(event.target.value)} />
            <p id="account-password-length" className="mt-1 text-xs text-ep-muted">
              Use at least {MIN_PASSWORD_LENGTH} characters.
            </p>
          </div>
        )}

        {message && <p role="status" className="text-sm text-ep-navy">{message}</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={busy}
          className="w-full rounded-lg bg-ep-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-ep-blue-hover disabled:opacity-60">
          {busy ? "Please wait…" : enteringCode
            ? recovery ? "Set new password" : "Verify email"
            : mode === "signup" ? "Create account" : "Send code"}
        </button>

        {enteringCode ? (
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <button type="button" className={linkClass} disabled={busy} onClick={() => {
              if (emailInput.current?.reportValidity()) void run(sendCode);
            }}>
              Send a new code
            </button>
            <button type="button" className={linkClass} disabled={busy} onClick={changeEmail}>
              {mode === "signup" ? "Start over" : "Back to email"}
            </button>
          </div>
        ) : mode !== "signup" && (
          <button type="button" className={linkClass} disabled={busy} onClick={() => setEnteringCode(true)}>
            I already have a code
          </button>
        )}
      </form>

      <p className="mt-6 text-center text-sm">
        <Link href="/signin" className={linkClass}>Back to sign in</Link>
      </p>
    </div>
  );
}
