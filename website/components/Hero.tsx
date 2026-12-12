import { ArrowRight } from "lucide-react";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import { BeforeAfterSlider } from "@/components/ui/BeforeAfterSlider";

export function Hero() {
  return (
    <section aria-labelledby="home-title" className="pt-16 bg-gradient-to-br from-white via-ep-surface to-ep-mint">
      <div className="mx-auto grid max-w-7xl items-center gap-9 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1fr_1.1fr] lg:gap-12 lg:py-24">
        <div>
          <h1 id="home-title" className="text-balance text-4xl font-extrabold leading-[1.08] tracking-tight text-ep-navy sm:text-5xl xl:text-6xl">
            Find a real estate editing team that <span className="text-ep-blue">matches your style.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ep-muted">
            Compare portfolios from human editing teams, try an edit on your own listing photos, and work with the team you choose.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <SampleJourneyLink href="/editors" className="btn-primary">
              Compare editing teams <ArrowRight size={18} aria-hidden />
            </SampleJourneyLink>
            <SampleJourneyLink href="/samples/request#request" className="btn-outline">
              Request a free sample
            </SampleJourneyLink>
          </div>
        </div>
        <figure className="min-w-0">
          <BeforeAfterSlider
            priority
            beforeSrc="/images/before-after/multiple-exposure-before.jpg"
            afterSrc="/images/before-after/multiple-exposure-after.jpg"
            beforeAlt="Kitchen with warm lighting and bright windows before editing"
            afterAlt="Kitchen with neutral cabinets and visible window detail after HDR blending"
            label="Compare the kitchen before and after HDR blending"
            className="aspect-[3/2] shadow-xl"
          />
          <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-2 text-sm text-ep-muted">
            <strong className="text-ep-navy">Kitchen · HDR blend</strong>
            <span>Drag the slider to compare</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
