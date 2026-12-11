import { ArrowUpRight, Images } from "lucide-react";

export const portfolioLinkStyle = "group inline-flex min-h-11 items-center gap-2 rounded-full border border-ep-blue/20 bg-ep-blue-50 px-4 py-2 text-sm font-bold text-ep-blue transition-colors hover:border-ep-blue/50 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ep-blue";

export function StudioPortfolioLink({
  folder,
  teamName,
}: {
  folder: { url: string; provider: string };
  teamName: string;
}) {
  return (
    <a
      href={folder.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`View ${teamName}’s full portfolio on ${folder.provider} (opens in a new tab)`}
      className={portfolioLinkStyle}
    >
      <Images size={17} aria-hidden="true" />
      View full portfolio
      <ArrowUpRight size={16} className="motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
    </a>
  );
}
