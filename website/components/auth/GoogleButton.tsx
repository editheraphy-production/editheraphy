"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { SITE_URL } from "@/lib/site-url";

export function GoogleButton({ next }: { next?: string }) {
  const [loading, setLoading] = useState(false);

  async function handleSignIn() {
    setLoading(true);
    // SITE_URL, never window.location.origin — see lib/site-url.ts for why
    // that matters on a Supabase project shared by every TBC app.
    const callback = new URL(`${SITE_URL}/auth/callback`);
    if (next) callback.searchParams.set("next", next);

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
  }

  return (
    <button
      type="button"
      onClick={handleSignIn}
      disabled={loading}
      className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-ep-border bg-white py-2.5 text-sm font-semibold text-ep-navy transition hover:bg-ep-surface disabled:opacity-50"
    >
      <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2.5 24 .5 14.6.5 6.5 5.9 2.6 13.8l7.8 6.1C12.3 13.9 17.7 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
        <path fill="#FBBC05" d="M10.4 28.4c-.5-1.5-.8-3-.8-4.4s.3-3 .8-4.4l-7.8-6.1C1 16.7 0 20.2 0 24s1 7.3 2.6 10.5l7.8-6.1z" />
        <path fill="#34A853" d="M24 47.5c6.2 0 11.5-2.1 15.3-5.6l-7.5-5.8c-2.1 1.4-4.8 2.2-7.8 2.2-6.3 0-11.7-4.4-13.6-10.4l-7.8 6.1C6.5 42.1 14.6 47.5 24 47.5z" />
      </svg>
      {loading ? "Redirecting…" : "Continue with Google"}
    </button>
  );
}
