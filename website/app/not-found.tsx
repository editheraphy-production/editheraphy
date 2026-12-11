import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";

export default function NotFound() {
  return (
    <MarketingShell>
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-20 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-ep-muted">
          404
        </p>
        <h1 className="mt-4 font-display text-4xl font-bold text-ep-ink sm:text-5xl">
          Page not found
        </h1>
        <p className="mt-4 max-w-md text-ep-muted">
          This page doesn&apos;t exist or may have moved. Head back home or
          start a new editing order.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-ep-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-ep-ink/90"
          >
            Back to home
          </Link>
          <Link
            href="/order"
            className="rounded-full border border-ep-border bg-white px-6 py-3 text-sm font-semibold text-ep-ink transition hover:border-ep-ink/20"
          >
            Start an order
          </Link>
        </div>
      </div>
    </MarketingShell>
  );
}
