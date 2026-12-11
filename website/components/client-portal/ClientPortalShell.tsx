"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface ClientSession {
  userId: string;
  teamId: string | null;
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

export function ClientPortalShell({
  children,
  session,
}: {
  children: ReactNode;
  session: ClientSession;
}) {
  const router = useRouter();
  const [queryClient] = useState(() => new QueryClient());
  const [signOutError, setSignOutError] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/signin");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      setSignOutError(true);
      return;
    }
    window.location.replace("/signin");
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
          <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
            {signOutError && <p role="alert" className="mb-4 text-sm text-red-600">Couldn&apos;t sign out. Please try again.</p>}
            {children}
          </div>
        </div>
      </ClientSessionContext.Provider>
    </QueryClientProvider>
  );
}
