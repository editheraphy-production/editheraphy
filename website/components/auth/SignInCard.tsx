"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { safeNextPath } from "@/lib/site-url";

type Props = {
  googleEnabled: boolean;
  next?: string;
  initialError?: string;
  passwordReset?: boolean;
};

const ERROR_COPY: Record<string, string> = {
  auth: "Sign-in failed. Please try again.",
  not_admin: "That Google account isn't the operator account.",
  link: "That sign-in link has expired or was already used. Sign in with Google using the same email, or request a new link from your sample page.",
};

export function SignInCard({ googleEnabled, next, initialError, passwordReset }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading">("idle");
  const [emailUnconfirmed, setEmailUnconfirmed] = useState(false);
  const [error, setError] = useState(
    initialError ? (ERROR_COPY[initialError] ?? ERROR_COPY.auth) : "",
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setError("");
    setEmailUnconfirmed(false);

    try {
      if (!email.includes("@")) {
        const response = await fetch("/api/auth/studio-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: email, password }),
        });
        const result = await response.json();
        if (!response.ok) {
          setError(result.error);
          return;
        }
        window.location.assign(result.redirectTo);
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setEmailUnconfirmed(signInError.code === "email_not_confirmed");
        setError(signInError.code === "email_not_confirmed"
          ? "Verify your email before signing in."
          : signInError.code === "invalid_credentials"
            ? "Incorrect email or password."
            : "We couldn't sign you in. Please try again.");
        return;
      }

      const res = await fetch("/api/auth/resolve", { cache: "no-store" });
      if (!res.ok) throw new Error("Account resolution failed");

      const { redirectTo } = (await res.json()) as { redirectTo: string };
      router.replace(safeNextPath(next ?? null) ?? redirectTo);
      router.refresh();
    } catch {
      setError("We couldn't load your account. Please try again.");
    } finally {
      setStatus("idle");
    }
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-ep-border bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-ep-navy">Sign in</h1>
      <p className="mt-2 text-sm text-ep-muted">
        One sign-in for photographers, editing teams and customers — we&apos;ll
        take you to the right place.
      </p>

      {passwordReset && !error && (
        <p role="status" className="mt-5 text-sm text-ep-navy">
          Your password was updated. You can now sign in.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-5 text-sm text-red-600">
          {error}
          {emailUnconfirmed && <Link href="/verify-email" className="ml-1 font-semibold underline">Enter a verification code</Link>}
        </p>
      )}

      {googleEnabled && (
        <>
          <div className="mt-6">
            <GoogleButton next={next} />
          </div>
          <div className="my-5 flex items-center gap-3 text-xs text-ep-muted">
            <span className="h-px flex-1 bg-ep-border" />
            or
            <span className="h-px flex-1 bg-ep-border" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className={googleEnabled ? "" : "mt-6"}>
        <div className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-xs font-semibold text-ep-navy"
            >
              Email or studio username
            </label>
            <input
              id="email"
              type="text"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-ep-border px-3 py-2.5 text-sm text-ep-navy focus:border-ep-blue focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-xs font-semibold text-ep-navy"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-ep-border px-3 py-2.5 text-sm text-ep-navy focus:border-ep-blue focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full rounded-lg bg-ep-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ep-blue-hover disabled:opacity-60"
          >
            {status === "loading" ? "Signing in…" : "Sign in"}
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs">
        <Link href="/reset-password" className="font-semibold text-ep-blue">
          Forgot password?
        </Link>
        <Link href="/verify-email" className="font-semibold text-ep-blue">
          Verify email
        </Link>
      </div>

      <p className="mt-6 text-center text-xs text-ep-muted">
        New here?{" "}
        <Link href="/join" className="font-semibold text-ep-blue">
          Create an account
        </Link>
      </p>
    </div>
  );
}
