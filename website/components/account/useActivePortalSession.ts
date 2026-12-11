"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { portalForRole, type SignInPortal } from "@/components/account/portals";

export type ActivePortalSession = {
  email: string | null;
  portal: SignInPortal;
};

/**
 * Reads the Supabase session already stored in the browser so the account menu
 * can offer a one-click "continue to your dashboard" instead of a login form.
 * Resolves to null when nobody is signed in (also the case at build time, where
 * the Supabase client is built from placeholder env vars).
 */
export function useActivePortalSession(): ActivePortalSession | null {
  const [active, setActive] = useState<ActivePortalSession | null>(null);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const user = data.session?.user;
        setActive(
          user
            ? { email: user.email ?? null, portal: portalForRole(user.app_metadata?.role) }
            : null,
        );
      })
      .catch(() => {
        if (mounted) setActive(null);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const user = session?.user;
        setActive(
          user
            ? { email: user.email ?? null, portal: portalForRole(user.app_metadata?.role) }
            : null,
        );
      },
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return active;
}
