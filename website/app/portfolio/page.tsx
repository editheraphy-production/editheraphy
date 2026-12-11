import type { Metadata } from "next";
import Link from "next/link";
import { createServiceClient } from "@/lib/supabase-server";
import { StudioPortfolios } from "@/components/portfolio/StudioPortfolios";
import { PortfolioGrid } from "@/components/portfolio/PortfolioGrid";
import { PageHero } from "@/components/layout/PageHero";
import type { PortfolioItem } from "@/types";

export const metadata: Metadata = {
  title: "Portfolio",
  description:
    "Before and after examples of our real estate photo editing work — HDR, sky replacement, virtual staging, twilight conversions.",
};

export const revalidate = 3600;

export default async function PortfolioPage() {
  let items: PortfolioItem[] = [];
  try {
    const db = createServiceClient();
    const { data } = await db
      .from("edi_portfolio_items")
      .select("*")
      .eq("is_published", true)
      .order("sort_order");
    items = (data as PortfolioItem[]) ?? [];
  } catch {
    // DB unavailable
  }

  return (
    <>
      <PageHero
        eyebrow="Portfolio"
        title="Real estate editing portfolio"
        description="Explore our editing teams and compare before-and-after examples."
      />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <StudioPortfolios items={items} />
        <section aria-labelledby="before-after-title" className="mt-14">
          <h2 id="before-after-title" className="mb-6 text-2xl font-bold tracking-tight text-ep-navy">
            Before &amp; after examples
          </h2>
          <PortfolioGrid items={items} />
        </section>
        <div className="mt-16 text-center">
          <Link
            href="/order"
            className="btn-primary inline-flex cursor-pointer"
          >
            Order your edits
          </Link>
        </div>
      </div>
    </>
  );
}
