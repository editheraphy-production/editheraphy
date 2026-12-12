import Image from "next/image";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import { ArrowRight } from "lucide-react";
import { ScrollReveal } from "@/components/ScrollReveal";
import { PARTNER_TEAMS } from "@/lib/partners";

// Homepage social-proof band: "the team behind the edits". Lightweight — reads
// straight from lib/partners.ts (no Supabase), Creative Estates first. This is
// proof, not a recruiting pitch; the join CTA lives on /editors.
export function PartnerSpotlight() {
  return (
    <section style={{ padding: "100px 24px", background: "var(--ep-surface)" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="ep-label justify-center">The team behind the edits</p>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ep-navy sm:text-3xl">
              Real editing studios, not a black box
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ep-muted">
              Your listings are finished by a dedicated partner studio that
              learns your style — vetted, quality-checked, and backed by
              Editheraphy. Meet the teams doing the work.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {PARTNER_TEAMS.map((team, i) => (
            <ScrollReveal key={team.slug} delay={((i % 3) + 1) as 1 | 2 | 3}>
              <article className="ep-proof-card flex h-full items-start gap-5 p-6 sm:p-7">
                {team.logoUrl && (
                  <div
                    className="flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-ep-navy p-2.5 ring-1 ring-ep-border"
                    style={{ width: 80, height: 80 }}
                  >
                    <Image
                      src={team.logoUrl}
                      alt={`${team.name} logo`}
                      width={80}
                      height={80}
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-ep-navy">
                    <SampleJourneyLink href={`/editors/${team.slug}`} className="hover:underline">{team.name}</SampleJourneyLink>
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-ep-teal">
                    {team.yearsActive}{" "}
                    {team.yearsActive === 1 ? "year" : "years"} with Editheraphy
                    {" · "}
                    {team.activeClientsBand}
                  </p>
                  {team.tagline && (
                    <p className="mt-3 text-sm italic leading-relaxed text-ep-muted">
                      &ldquo;{team.tagline}&rdquo;
                    </p>
                  )}
                  <SampleJourneyLink
                    href={`/editors/${team.slug}`}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ep-blue transition-colors hover:text-ep-blue-hover"
                  >
                    See their work
                    <ArrowRight size={15} aria-hidden="true" />
                  </SampleJourneyLink>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
