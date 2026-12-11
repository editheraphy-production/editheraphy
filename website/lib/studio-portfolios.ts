import { z } from "zod";
import { PARTNER_TEAMS } from "@/lib/partners";

const studioPortfolioSchema = z.object({
  folderUrl: z.url().optional(),
  previewItemId: z.string().min(1).optional(),
  itemIds: z.array(z.string().min(1)).optional(),
});

export function readPortfolioSettings(): Record<string, unknown> {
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

export function getStudioPortfolio(
  slug: string,
  settings = readPortfolioSettings(),
) {
  const config = studioPortfolioSchema.safeParse(settings[slug]).data;
  const team = PARTNER_TEAMS.find((studio) => studio.slug === slug);
  return {
    folder: approvedFolder(config?.folderUrl) ?? approvedFolder(team?.publicPortfolioUrl),
    previewItemId: config?.previewItemId,
    itemIds: config?.itemIds ?? [],
  };
}
