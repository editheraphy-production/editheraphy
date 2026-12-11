"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type AccountSession = {
  email: string | null;
  role: string;
  redirectTo: string;
};

/**
 * The signed-in account, or null. Role resolution happens server-side
 * (/api/auth/resolve) because it reads tables the browser must not query
 * directly — the client only learns the answer, never the lookup.
 */
export function useAccountSession(): AccountSession | null {
  const [session, setSession] = useState<AccountSession | null>(null);

  useEffect(() => {
    let mounted = true;

    async function load() {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.user) {
        if (mounted) setSession(null);
        return;
      }
      try {
        const res = await fetch("/api/auth/resolve");
        if (!res.ok) throw new Error("unresolved");
        const { role, redirectTo } = await res.json();
        if (mounted) {
          setSession({ email: data.session.user.email ?? null, role, redirectTo });
        }
      } catch {
        if (mounted) setSession(null);
      }
    }

    void load();
    const { data: listener } = supabase.auth.onAuthStateChange(() => void load());
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return session;
}
