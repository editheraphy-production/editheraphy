import Link from "next/link";
import type { PublicStudio } from "@/lib/public-studios";

export function StudioSampleAction({ studio, name }: { studio?: PublicStudio; name: string }) {
  if (!studio?.acceptsSamples) {
    return <>
      <span className="text-sm text-ep-muted">Samples currently unavailable</span>
      <Link href="/samples/request?team=match#request" className="btn-outline inline-flex">
        Help me find a team
      </Link>
    </>;
  }

  return (
    <Link
      href={`/samples/request?team=${encodeURIComponent(studio.slug)}#request`}
      aria-label={`Request a free sample from ${name}`}
      className="btn-primary inline-flex"
      data-cta="sample_request_team"
      data-team={studio.slug}
    >
      Request a free sample
    </Link>
  );
}
