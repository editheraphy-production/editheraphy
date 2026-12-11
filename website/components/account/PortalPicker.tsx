"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SIGN_IN_PORTALS } from "@/components/account/portals";
import { useActivePortalSession } from "@/components/account/useActivePortalSession";

/**
 * The three sign-in doors, side by side, so a photographer or an editing team
 * never has to hunt for their own login from /account.
 */
export function PortalPicker() {
  const session = useActivePortalSession();

  return (
    <div>
      {session && (
        <Link
          href={session.portal.dashboardHref}
          className="mb-4 flex items-center justify-between gap-4 rounded-2xl bg-ep-navy px-5 py-4 text-white transition hover:opacity-90"
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold">
              You&apos;re already signed in — continue to your{" "}
              {session.portal.title.replace(/s$/, "").toLowerCase()} dashboard
            </span>
            <span className="block truncate text-xs opacity-75">
              {session.email ?? "Signed in"}
            </span>
          </span>
          <ArrowRight size={18} className="shrink-0" />
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {SIGN_IN_PORTALS.map((portal) => {
          const Icon = portal.icon;
          return (
            <Link
              key={portal.key}
              href={portal.loginHref}
              className="group flex flex-col rounded-2xl border border-ep-border bg-white p-5 transition hover:border-ep-blue hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ep-mint text-ep-blue">
                <Icon size={18} />
              </span>
              <span className="mt-3 font-bold text-ep-navy">{portal.title}</span>
              <span className="mt-1 flex-1 text-sm leading-snug text-ep-muted">
                {portal.description}
              </span>
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ep-blue">
                {portal.label}
                <ArrowRight
                  size={14}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
