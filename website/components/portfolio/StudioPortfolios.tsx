import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { z } from "zod";
import { BeforeAfterSlider } from "@/components/ui/BeforeAfterSlider";
import { PARTNER_TEAMS } from "@/lib/partners";
import type { PortfolioItem } from "@/types";

const studioPortfolioSchema = z.object({
  folderUrl: z.url().optional(),
  previewItemId: z.string().min(1).optional(),
});

function readPortfolioSettings(): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(process.env.EDITOR_PUBLIC_PORTFOLIOS ?? "{}");
    return z.record(z.string(), z.unknown()).parse(parsed);
  } catch {
    console.error("[portfolio] Invalid EDITOR_PUBLIC_PORTFOLIOS configuration");
    return {};
  }
}

function approvedFolder(value: string | undefined) {
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  if (url.hostname === "drive.google.com" && /^\/drive\/(?:u\/\d+\/)?folders\/[\w-]+\/?$/.test(url.pathname)) {
    return { url: url.href, provider: "Google Drive" };
  }
  if (["dropbox.com", "www.dropbox.com"].includes(url.hostname) &&
      /^\/(?:scl\/fo|sh)\/[\w-]+(?:\/[\w-]+)?\/?$/.test(url.pathname)) {
    return { url: url.href, provider: "Dropbox" };
  }
  return null;
}

export function StudioPortfolios({ items }: { items: PortfolioItem[] }) {
  const settings = readPortfolioSettings();

  return (
    <section id="studio-portfolios" aria-labelledby="studio-portfolios-title" className="scroll-mt-24">
      <div className="mb-6">
        <h2 id="studio-portfolios-title" className="text-2xl font-bold tracking-tight text-ep-navy sm:text-3xl">
          Explore editing teams
        </h2>
        <p className="mt-2 text-sm text-ep-muted">
          Compare studio specialties and explore their work before requesting a sample.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {PARTNER_TEAMS.map((team) => {
          const config = studioPortfolioSchema.safeParse(settings[team.slug]).data;
          const folder = approvedFolder(config?.folderUrl);
          const preview = items.find((item) => item.is_published && item.id === config?.previewItemId);
          return (
            <article key={team.slug} className="flex flex-col overflow-hidden rounded-3xl border border-ep-border bg-white shadow-sm">
              {preview && (
                <BeforeAfterSlider
                  beforeSrc={preview.before_image_url}
                  afterSrc={preview.after_image_url}
                  beforeAlt={`Before editing by ${team.name}`}
                  afterAlt={`After editing by ${team.name}`}
                  className="aspect-[16/9]"
                />
              )}
              <div className={`flex items-center gap-4 border-b border-ep-border p-5 sm:p-6 ${team.featured
                ? "bg-gradient-to-br from-ep-blue-50 to-white"
                : "bg-gradient-to-br from-ep-mint to-white"}`}>
                {team.logoUrl && (
                  <Image src={team.logoUrl} alt="" width={64} height={64}
                    className="h-16 w-16 shrink-0 rounded-xl bg-ep-navy object-contain" />
                )}
                <div>
                  <h3 className="text-xl font-bold tracking-tight text-ep-navy">{team.name}</h3>
                  {team.tagline && <p className="mt-1 text-sm text-ep-muted">{team.tagline}</p>}
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-5 p-5 sm:p-6">
                {preview?.caption && <p className="text-sm text-ep-muted">{preview.caption}</p>}
                <ul aria-label="Editing specialties" className="flex flex-wrap gap-2">
                  {team.specialties.map((specialty) => (
                    <li key={specialty} className="rounded-full border border-ep-border bg-ep-surface px-3 py-1 text-xs font-medium text-ep-navy">
                      {specialty}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-3">
                  {folder && (
                    <a href={folder.url} target="_blank" rel="noopener noreferrer"
                      aria-label={`View ${team.name}’s full portfolio on ${folder.provider} (opens in a new tab)`}
                      className="btn-primary inline-flex items-center gap-2">
                      View full portfolio <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  )}
                  <Link href={`/editors#${team.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-ep-blue">
                    View studio <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
