import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { PublicStudio } from "@/lib/public-studios";
import { STUDIO_AVAILABILITY } from "@/lib/studio-availability";

export function PublishedStudioCard({ team, detail = false }: { team: PublicStudio; detail?: boolean }) {
  return (
    <article className="space-y-4 rounded-3xl border border-ep-border bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        {team.logo_url && <Image unoptimized src={team.logo_url} alt="" width={64} height={64} className="size-16 rounded-lg object-contain" />}
        {!detail && <h3 className="text-xl font-bold text-ep-navy">{team.display_name}</h3>}
        <span className="rounded-full bg-ep-surface px-3 py-1 text-xs font-semibold text-ep-navy">{STUDIO_AVAILABILITY[team.availability]}</span>
      </div>
      {team.bio && <p className="whitespace-pre-line text-sm leading-relaxed text-ep-muted">{team.bio}</p>}
      {team.specialties.length > 0 && <ul aria-label="Editing specialties" className="flex flex-wrap gap-2">
        {team.specialties.map((specialty: string) => <li key={specialty} className="rounded-full border border-ep-border px-3 py-1 text-xs">{specialty}</li>)}
      </ul>}
      <div className="flex flex-wrap items-center gap-3">
        {team.acceptsSamples && <Link href={`/samples/request?team=${encodeURIComponent(team.slug)}#request`} className="btn-primary inline-flex">Request a free sample</Link>}
        {!detail && <Link href={`/editors/${encodeURIComponent(team.slug)}`} className="btn-outline inline-flex items-center gap-2">View studio <ArrowRight size={16} aria-hidden="true" /></Link>}
        {detail && !team.acceptsSamples && <Link href="/samples/request" className="btn-outline inline-flex">Find an available studio</Link>}
      </div>
    </article>
  );
}
