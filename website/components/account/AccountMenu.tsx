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
  variant?: "desktop" | "mobile";
  onNavigate?: () => void;
};

/**
 * Collapsed to one door. This used to list three portal logins; picking the
 * right one was the user's problem to solve, which is exactly what /signin
 * removed — resolveAccountContext works it out from the database instead.
 */
export function AccountMenu({ variant = "desktop", onNavigate }: Props) {
  const router = useRouter();
  const session = useAccountSession();

  async function handleSignOut() {
    await supabase.auth.signOut();
    onNavigate?.();
    router.replace("/");
    router.refresh();
  }

  const isMobile = variant === "mobile";

  if (!session) {
    return (
      <Link
        href="/signin"
        onClick={onNavigate}
        className={
          isMobile
            ? "text-base font-medium text-ep-navy"
            : "inline-flex items-center gap-1.5 text-sm font-medium text-ep-muted transition-colors hover:text-ep-navy"
        }
      >
        {!isMobile && <UserRound size={15} />}
        Sign in
      </Link>
    );
  }

  return (
    <div
      className={
        isMobile ? "flex flex-col gap-2" : "flex items-center gap-3 text-sm"
      }
    >
      <Link
        href={session.redirectTo}
        onClick={onNavigate}
        className="flex items-center gap-2 font-medium text-ep-navy"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ep-mint text-ep-blue">
          <UserRound size={14} />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-semibold leading-tight">
            {ROLE_LABEL[session.role] ?? "Account"}
          </span>
          {session.email && (
            <span className="block truncate text-[11px] font-normal text-ep-muted">
              {session.email}
            </span>
          )}
        </span>
      </Link>
      <button
        type="button"
        onClick={handleSignOut}
        aria-label="Sign out"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ep-muted transition-colors hover:text-ep-navy"
      >
        <LogOut size={14} />
        {isMobile && "Sign out"}
      </button>
    </div>
  );
}
