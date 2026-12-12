import { SAMPLE_OFFER } from "@/lib/sample-offer";
import type { Metadata } from "next";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import Link from "next/link";
import { getPublishedPortfolio, showcasePhotos } from "@/lib/portfolio-showcase";
import { StudioPortfolios } from "@/components/portfolio/StudioPortfolios";
import { PortfolioGrid } from "@/components/portfolio/PortfolioGrid";
import { PageHero } from "@/components/layout/PageHero";

export const metadata: Metadata = {
  title: "Portfolio",
  description:
    "Before and after examples of our real estate photo editing work — HDR, sky replacement, virtual staging, twilight conversions.",
};

export const revalidate = 3600;

export default async function PortfolioPage() {
  const items = await getPublishedPortfolio();

  return (
    <>
      <PageHero
        eyebrow="Portfolio"
        title="Real estate editing portfolio"
        description="Explore our editing teams and compare before-and-after examples."
      />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <PortfolioGrid photos={showcasePhotos(items)} />
        <div className="mt-16"><StudioPortfolios items={items} /></div>
        <div className="mt-16 text-center">
          <Link
            href="/order"
            className="btn-primary inline-flex cursor-pointer"
          >
            Order your edits
          </Link>
        </div>
        <div className="mt-8 text-center">
          <p className="font-semibold text-ep-navy">{SAMPLE_OFFER}</p>
          <SampleJourneyLink href="/samples/request#request" className="btn-outline mt-4 inline-flex">
            Request a free sample
          </SampleJourneyLink>
        </div>
      </div>
    </>
  );
}
