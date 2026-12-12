import { SAMPLE_OFFER } from "@/lib/sample-offer";
import { StudioRefresh } from "@/components/partners/StudioRefresh";
import type { Metadata } from "next";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import Link from "next/link";
import { ArrowDown, ArrowRight, Images, Send, UserCheck } from "lucide-react";
import { MarketingShell } from "@/components/MarketingShell";
import { StudioPortfolios } from "@/components/portfolio/StudioPortfolios";
import { BeforeAfterSlider } from "@/components/ui/BeforeAfterSlider";
import { publicStudios } from "@/lib/public-studios";
import { PublishedStudioCard } from "@/components/partners/PublishedStudioCard";
import { PARTNER_TEAMS } from "@/lib/partners";
import { getStudioPortfolio, readPortfolioSettings } from "@/lib/studio-portfolios";
import { createServiceClient } from "@/lib/supabase-server";
import type { PortfolioItem } from "@/types";

export const metadata: Metadata = {
  title: "Find a Real Estate Photo Editing Team",
  description: `Compare editing studios and explore their portfolios. ${SAMPLE_OFFER}`,
};

export const dynamic = "force-dynamic";

const steps = [
  {
    icon: Images,
    title: "Explore editing teams",
    description: "Browse studio profiles, specialties, and portfolio examples to find a style that fits your listings.",
  },
  {
    icon: Send,
    title: "Send a free sample",
    description: "Choose a studio or ask us to help you find a team. Share your photos and editing instructions.",
  },
  {
    icon: UserCheck,
    title: "Review the edits and connect",
    description: "Approve the sample to connect with your studio, then send orders and share feedback through Editheraphy.",
  },
];

async function loadStudioPreviews(): Promise<PortfolioItem[]> {
  const settings = readPortfolioSettings();
  const ids = PARTNER_TEAMS.flatMap((team) => {
    const { previewItemId } = getStudioPortfolio(team.slug, settings);
    return previewItemId ? [previewItemId] : [];
  });
  if (!ids.length) return [];
  try {
    const { data, error } = await createServiceClient()
      .from("edi_portfolio_items")
      .select("id, category, before_image_url, after_image_url, caption, sort_order, is_published")
      .eq("is_published", true)
      .in("id", ids);
    if (error) throw error;
    return data ?? [];
  } catch (error) {
    console.error("[editing teams] Could not load studio previews", error);
    return [];
  }
}

export default async function EditorsPage() {
  const [previews, approved] = await Promise.all([loadStudioPreviews(), publicStudios()]);
  const studios = approved.filter(({ slug }) => !PARTNER_TEAMS.some((team) => team.slug === slug));

  return (
    <MarketingShell contentClassName="min-h-screen bg-ep-mint pt-16 pb-24 md:pb-12">
      <StudioRefresh />
      <section aria-labelledby="editors-title" className="border-b border-ep-border bg-gradient-to-br from-ep-mint via-white to-ep-blue-50">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
          <div>
            <p className="ep-label mb-3 text-ep-blue">For real estate photographers</p>
            <h1 id="editors-title" className="max-w-xl text-4xl font-bold leading-tight tracking-tight text-ep-navy sm:text-5xl">
              Find an editing team that fits your style
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-ep-muted sm:text-lg">
              Compare vetted studios in one place. {SAMPLE_OFFER}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="#studio-portfolios" className="btn-primary inline-flex items-center gap-2">
                Browse editing teams <ArrowDown size={16} aria-hidden="true" />
              </Link>
              <SampleJourneyLink href="/samples/request#request" className="btn-outline inline-flex">Request a free sample</SampleJourneyLink>
            </div>
          </div>
          <figure className="overflow-hidden rounded-2xl border border-ep-border bg-white shadow-sm">
            <BeforeAfterSlider
              beforeSrc="/images/before-after/multiple-exposure-before.jpg"
              afterSrc="/images/before-after/multiple-exposure-after.jpg"
              beforeAlt="Listing interior before HDR blending"
              afterAlt="Listing interior after HDR blending"
              className="aspect-[16/10]"
            />
            <figcaption className="border-t border-ep-border px-4 py-3 text-sm text-ep-muted">
              HDR blending example
            </figcaption>
          </figure>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <section aria-labelledby="matching-title">
          <h2 id="matching-title" className="text-2xl font-bold tracking-tight text-ep-navy sm:text-3xl">How it works</h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, description }) => (
              <li key={title} className="rounded-2xl border border-ep-border bg-white p-5 shadow-sm">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-ep-blue-50 text-ep-blue">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-bold text-ep-navy">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ep-muted">{description}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-12 sm:mt-16">
          <StudioPortfolios items={previews} studios={approved} />
          {studios.length > 0 && <section className="mt-8" aria-labelledby="approved-studios">
            <h2 id="approved-studios" className="mb-4 text-xl font-bold text-ep-navy">More editing teams</h2>
            <div className="grid gap-5 md:grid-cols-2">
              {studios.map((team) => <PublishedStudioCard key={team.id} team={team} />)}
            </div>
          </section>}
        </div>

        <section aria-labelledby="help-match-title" className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ep-border bg-white px-5 py-5 sm:px-6">
          <div>
            <h2 id="help-match-title" className="font-bold text-ep-navy">Need help choosing a studio?</h2>
            <p className="mt-1 text-sm text-ep-muted">Tell us about your editing style and we’ll help you find a match.</p>
          </div>
          <SampleJourneyLink href="/samples/request#request" className="inline-flex items-center gap-2 text-sm font-semibold text-ep-blue">
            Help me choose <ArrowRight size={16} aria-hidden="true" />
          </SampleJourneyLink>
        </section>

        <div id="join" className="mt-10 flex scroll-mt-24 flex-wrap items-center justify-between gap-4 border-t border-ep-border pt-5 text-sm">
          <SampleJourneyLink href="/pricing" className="font-semibold text-ep-blue">See editing prices</SampleJourneyLink>
          <p className="text-ep-muted">
            Edit real estate photos? <Link href="/join/editor" className="font-semibold text-ep-blue hover:underline">Apply as an editor</Link>
          </p>
        </div>
      </div>
    </MarketingShell>
  );
}
