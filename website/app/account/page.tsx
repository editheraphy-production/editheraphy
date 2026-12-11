import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { PageHero } from "@/components/layout/PageHero";
import { OrderLookupForm } from "@/components/account/OrderLookupForm";
import { PortalPicker } from "@/components/account/PortalPicker";

export const metadata: Metadata = { title: "Sign in" };

// Customer landing. Partner editors and photographers never arrive here —
// resolveAccountContext sends them to their own dashboards.
export default function AccountPage() {
  return (
    <MarketingShell contentClassName="min-h-screen bg-ep-mint pt-20 pb-24 md:pb-12">
      <PageHero
        eyebrow="Account"
        title="Your orders"
        description="Track an order by ID, or sign in to see everything you've ordered in one place."
      />

      <div className="mx-auto max-w-lg px-4 pb-16 sm:px-6">
        <div className="rounded-2xl border border-ep-border bg-white p-6">
          <h2 className="font-bold text-ep-navy">Look up an order</h2>
          <p className="mb-4 mt-1 text-sm text-ep-muted">
            No sign in needed — use the order ID from your confirmation email.
          </p>
          <OrderLookupForm />
        </div>

        <div className="mt-8 flex flex-wrap gap-4 text-sm">
          <Link
            href="/order"
            className="font-semibold text-ep-blue hover:underline"
          >
            Place new order
          </Link>
          <Link
            href="/listings"
            className="font-semibold text-ep-teal hover:underline"
          >
            Property listings
          </Link>
          <Link
            href="/signin"
            className="font-semibold text-ep-muted hover:underline"
          >
            Sign in
          </Link>
        </div>
      </div>
    </MarketingShell>
  );
}
