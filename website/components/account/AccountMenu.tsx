"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAccountSession } from "@/components/account/useAccountSession";

const ROLE_LABEL: Record<string, string> = {
  admin: "Operator",
  editor: "Editing team",
  editor_pending: "Application pending",
  photographer: "Photographer",
  customer: "Customer",
  unknown: "Finish signing up",
};

type Props = {
  onNavigate?: () => void;
};

/**
 * Collapsed to one door. This used to list three portal logins; picking the
 * right one was the user's problem to solve, which is exactly what /signin
 * removed — resolveAccountContext works it out from the database instead.
 */
export function AccountMenu({ onNavigate }: Props) {
  const router = useRouter();
  const session = useAccountSession();

  async function handleSignOut() {
    await supabase.auth.signOut();
    onNavigate?.();
    router.replace("/");
    router.refresh();
  }

  if (!session) {
    return (
      <Link
        href="/signin"
        onClick={onNavigate}
        className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-ep-cta px-3 text-sm font-semibold text-white transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ep-blue focus-visible:ring-offset-2 sm:px-4"
      >
        <UserRound size={15} aria-hidden="true" />
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Link
        href={session.redirectTo}
        onClick={onNavigate}
        aria-label={ROLE_LABEL[session.role] ?? "Account"}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-ep-blue-50 px-2 font-medium text-ep-navy hover:bg-ep-surface sm:px-2.5"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ep-mint text-ep-blue">
          <UserRound size={14} aria-hidden="true" />
        </span>
        <span className="hidden min-w-0 sm:block">
          <span className="block max-w-24 truncate text-[13px] font-semibold leading-tight">
            {ROLE_LABEL[session.role] ?? "Account"}
          </span>
          {session.email && (
            <span className="block max-w-24 truncate text-[11px] font-normal text-ep-muted">
              {session.email}
            </span>
          )}
        </span>
      </Link>
      <button
        type="button"
        onClick={handleSignOut}
        aria-label="Sign out"
        className="inline-flex h-9 w-8 items-center justify-center rounded-lg text-ep-muted transition-colors hover:bg-ep-surface hover:text-ep-navy"
      >
        <LogOut size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
