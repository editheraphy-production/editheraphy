"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2 } from "lucide-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { PARTNER_CLIENT_ROLE } from "@/lib/partners-portal";

interface ClientSession {
  userId: string;
  teamId: string;
  clientId: string;
  email: string;
}

const ClientSessionContext = createContext<ClientSession | null>(null);

// Read the signed-in photographer's session. Safe only under ClientPortalShell.
export function useClientSession(): ClientSession {
  const ctx = useContext(ClientSessionContext);
  if (!ctx) {
    throw new Error("useClientSession must be used within ClientPortalShell");
  }
  return ctx;
}

// Client-side guard for the photographer portal. Mirrors PartnerDashboardShell
// but requires role 'partner_client' + a bound partner_client_id. Sessions are
// held client-side (no @supabase/ssr cookies), so the guard lives here; the data
// itself is protected by RLS scoped on auth.uid().
export function ClientPortalShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [queryClient] = useState(() => new QueryClient());
  const [session, setSession] = useState<ClientSession | null>(null);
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
      const clientId = user?.app_metadata?.partner_client_id as
        | string
        | undefined;

      if (!user || role !== PARTNER_CLIENT_ROLE || !teamId || !clientId) {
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
          clientId,
          email: user.email ?? "",
        });
        setState("ready");
      }
    }

    resolve();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      if (!s && active) {
        setState("denied");
        router.replace("/signin");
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
      <ClientSessionContext.Provider value={session}>
        <div className="min-h-screen bg-ep-surface">
          <header className="flex h-14 items-center justify-between bg-ep-navy px-6 text-white">
            <span className="text-sm font-bold">Editheraphy</span>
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
          <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">{children}</div>
        </div>
      </ClientSessionContext.Provider>
    </QueryClientProvider>
  );
}
