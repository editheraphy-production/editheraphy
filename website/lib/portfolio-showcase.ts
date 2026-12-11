import "server-only";
import { createServiceClient } from "@/lib/supabase-server";
import { PARTNER_TEAMS } from "@/lib/partners";
import { getStudioPortfolio, readPortfolioSettings } from "@/lib/studio-portfolios";
import { safeHref } from "@/lib/safe-url";
import type { PortfolioItem, ServiceType } from "@/types";

type Category = "Basic Edit" | "Interior HDR" | "Twilight / Dusk" | "Aerial / Drone" | "Virtual Staging" | "Exterior";
export type ShowcasePhoto = {
  id: string;
  title: string;
  category: Category;
  after: string;
  before?: string;
  studio?: string;
};

const categories: Partial<Record<ServiceType, Category>> = {
  basic_edit: "Basic Edit",
  hdr_blend: "Interior HDR",
  sky_replacement: "Exterior",
  twilight_conversion: "Twilight / Dusk",
  drone_edit: "Aerial / Drone",
  virtual_staging: "Virtual Staging",
};

const samples = [
  ["multiple-exposure", "Light-filled interior", "Interior HDR"],
  ["twilight", "A warm welcome after dusk", "Twilight / Dusk"],
  ["06", "Acreage from above", "Aerial / Drone"],
  ["virtual-staging", "A new look for an empty room", "Virtual Staging"],
  ["sky-replacement", "A clearer sky and brighter curb appeal", "Exterior"],
  ["07", "A home at blue hour", "Twilight / Dusk"],
] as const satisfies readonly (readonly [string, string, Category])[];

export async function getPublishedPortfolio(): Promise<PortfolioItem[]> {
  try {
    const { data, error } = await createServiceClient().from("edi_portfolio_items")
      .select("id, category, before_image_url, after_image_url, caption, sort_order, is_published")
      .eq("is_published", true).order("sort_order").limit(60);
    if (error) throw error;
    return (data ?? []) as PortfolioItem[];
  } catch {
    return [];
  }
}

function galleryImage(value: string) {
  return /^\/images\/[a-zA-Z0-9/_-]+\.(?:jpe?g|png|webp)$/i.test(value) ? value : safeHref(value);
}

export function showcasePhotos(items: PortfolioItem[], compact = false): ShowcasePhoto[] {
  const settings = readPortfolioSettings();
  const credits = new Map<string, string>();
  for (const team of PARTNER_TEAMS) {
    const { previewItemId, itemIds } = getStudioPortfolio(team.slug, settings);
    for (const id of [previewItemId, ...itemIds]) {
      if (id && !credits.has(id)) credits.set(id, team.name);
    }
  }

  const published = items.flatMap((item): ShowcasePhoto[] => {
    const category = categories[item.category];
    const after = galleryImage(item.after_image_url);
    if (!category || !after) return [];
    return [{
      id: item.id, title: item.caption || category, category, after,
      before: galleryImage(item.before_image_url) ?? undefined,
      studio: credits.get(item.id),
    }];
  });
  const featured = (compact ? published.slice(0, 6) : published);
  const bundled = samples.map(([id, title, category]): ShowcasePhoto => {
    if (/^\d+$/.test(id)) return { id, title, category, after: `/images/portfolio/portfolio-${id}.jpg` };
    return { id, title, category, after: `/images/before-after/${id}-after.jpg`, before: `/images/before-after/${id}-before.jpg` };
  });
  return [...featured, ...bundled.filter((photo) => !published.some(({ after }) => after === photo.after))];
}
