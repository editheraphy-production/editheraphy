import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import { ArrowUpRight } from "lucide-react";
import { PortfolioGrid } from "@/components/portfolio/PortfolioGrid";
import { getPublishedPortfolio, showcasePhotos } from "@/lib/portfolio-showcase";

export async function PortfolioGallery() {
  const photos = showcasePhotos(await getPublishedPortfolio(), true);
  return (
    <section id="gallery" aria-labelledby="home-portfolio-title" className="scroll-mt-20 bg-ep-surface px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="home-portfolio-title" className="text-3xl font-bold tracking-tight text-ep-navy sm:text-5xl">Real estate editing portfolio</h2>
            <p className="mt-3 text-ep-muted">Explore finished frames and open a comparison to inspect the edit.</p>
          </div>
          <SampleJourneyLink href="/portfolio" className="btn-outline inline-flex items-center gap-2">
            View full portfolio <ArrowUpRight size={17} aria-hidden="true" />
          </SampleJourneyLink>
        </div>
        <PortfolioGrid photos={photos} />
      </div>
    </section>
  );
}
