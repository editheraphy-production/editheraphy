import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingPage } from "@/components/layout/MarketingPage";
import { PartnerTeamCard } from "@/components/partners/PartnerTeamCard";
import { StudioPortfolioLink } from "@/components/portfolio/StudioPortfolioLink";
import { BeforeAfterSlider } from "@/components/ui/BeforeAfterSlider";
import { PARTNER_TEAMS } from "@/lib/partners";
import { getStudioPortfolio } from "@/lib/studio-portfolios";
import { createServiceClient } from "@/lib/supabase-server";

type PageProps = { params: Promise<{ slug: string }> };

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return PARTNER_TEAMS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const team = PARTNER_TEAMS.find((studio) => studio.slug === slug);
  if (!team) notFound();
  return {
    title: `${team.name} | Editing Teams`,
    description: `Explore ${team.name}’s real estate editing specialties and request a sample.`,
  };
}

async function loadPreview(id: string | undefined) {
  if (!id) return null;
  try {
    const { data, error } = await createServiceClient()
      .from("edi_portfolio_items")
      .select("before_image_url, after_image_url, caption")
      .eq("id", id)
      .eq("is_published", true)
      .maybeSingle();
    if (error) throw error;
    return data;
  } catch (error) {
    console.error("[studio portfolio] Could not load published preview", error);
    return null;
  }
}

export default async function StudioPage({ params }: PageProps) {
  const { slug } = await params;
  const team = PARTNER_TEAMS.find((studio) => studio.slug === slug);
  if (!team) notFound();

  const { folder, previewItemId } = getStudioPortfolio(team.slug);
  const preview = await loadPreview(previewItemId);

  return (
    <MarketingPage title={team.name} backHref="/editors" backLabel="All editing teams">
      <PartnerTeamCard team={team} variant={team.featured ? "spotlight" : "default"} />

      {(preview || folder) && (
        <section aria-labelledby="studio-portfolio-title" className="mt-10">
          <h2 id="studio-portfolio-title" className="mb-5 text-2xl font-bold text-ep-navy">Portfolio</h2>
          {preview && (
            <figure className="mb-5 max-w-3xl">
              <BeforeAfterSlider
                beforeSrc={preview.before_image_url}
                afterSrc={preview.after_image_url}
                beforeAlt={`Before editing by ${team.name}`}
                afterAlt={`After editing by ${team.name}`}
                className="aspect-[16/9]"
              />
              {preview.caption && <figcaption className="mt-2 text-sm text-ep-muted">{preview.caption}</figcaption>}
            </figure>
          )}
          {folder && <StudioPortfolioLink folder={folder} teamName={team.name} />}
        </section>
      )}
    </MarketingPage>
  );
}
