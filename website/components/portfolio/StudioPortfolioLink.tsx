import { ArrowUpRight } from "lucide-react";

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
      className="btn-primary inline-flex items-center gap-2"
    >
      View full portfolio <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );
}
