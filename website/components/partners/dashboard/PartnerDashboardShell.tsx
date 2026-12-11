"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogOut, Loader2 } from "lucide-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { PARTNER_EDITOR_ROLE } from "@/lib/partners-portal";

interface PartnerSession {
  userId: string;
  teamId: string;
  email: string;
  displayName: string | null;
}

const PartnerSessionContext = createContext<PartnerSession | null>(null);

// Read the signed-in editor's session inside dashboard components. Safe to call
// only under PartnerDashboardShell (the guard guarantees a value).
export function usePartnerSession(): PartnerSession {
  const ctx = useContext(PartnerSessionContext);
  if (!ctx) {
    throw new Error(
      "usePartnerSession must be used within PartnerDashboardShell",
    );
  }
  return ctx;
}

// Client-side route guard for /partners/dashboard/**. The app uses
// @supabase/supabase-js with client-held sessions (no @supabase/ssr cookies), so
// route protection lives here rather than in proxy.ts. Data is independently
// protected by RLS (auth.uid()-scoped) regardless of this UI guard.
export function PartnerDashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [queryClient] = useState(() => new QueryClient());
  const [session, setSession] = useState<PartnerSession | null>(null);
  const [state, setState] = useState<"checking" | "ready" | "denied">(
    "checking",
  );

  useEffect(() => {
    let active = true;

    async function resolve() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      const role = user?.app_metadata?.role;
      const teamId = user?.app_metadata?.partner_team_id as string | undefined;

      if (!user || role !== PARTNER_EDITOR_ROLE || !teamId) {
        if (active) {
          setState("denied");
          router.replace("/signin");
        }
        return;
      }

      if (active) {
        setSession({
          userId: user.id,
          teamId,
          email: user.email ?? "",
          displayName:
            (user.user_metadata?.display_name as string | undefined) ?? null,
        });
        setState("ready");
      }
    }

    resolve();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      if (!s) {
        if (active) {
          setState("denied");
          router.replace("/signin");
        }
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/signin");
  }

  if (state !== "ready" || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ep-surface">
        <Loader2 className="h-6 w-6 animate-spin text-ep-blue" aria-hidden />
        <span className="sr-only">Loading…</span>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <PartnerSessionContext.Provider value={session}>
        <div className="min-h-screen bg-ep-surface">
          <header className="flex h-14 items-center justify-between bg-ep-navy px-6 text-white">
            <Link href="/partners/dashboard" className="text-sm font-bold">
              Editheraphy · Partner studio
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <span className="hidden text-white/60 sm:inline">
                {session.email}
              </span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-white/70 transition-colors hover:text-white"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                Sign out
              </button>
            </div>
          </header>
          <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</div>
        </div>
      </PartnerSessionContext.Provider>
    </QueryClientProvider>
  );
}
