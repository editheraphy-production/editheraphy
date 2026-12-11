import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  Globe2,
  Users,
  Star,
  CheckCircle2,
  Instagram,
  Facebook,
  Award,
} from "lucide-react";
import type { PartnerTeam } from "@/lib/partners";

interface PartnerTeamCardProps {
  team: PartnerTeam;
  variant?: "default" | "spotlight";
  linkToProfile?: boolean;
}

function LogoTile({ team, size }: { team: PartnerTeam; size: "sm" | "lg" }) {
  if (!team.logoUrl) return null;
  const px = size === "lg" ? 128 : 72;
  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-ep-navy p-3 ring-1 ring-ep-border"
      style={{ width: px, height: px }}
    >
      <Image
        src={team.logoUrl}
        alt={`${team.name} logo`}
        width={px}
        height={px}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

function SocialLinks({ team }: { team: PartnerTeam }) {
  if (!team.instagramUrl && !team.facebookUrl) return null;
  return (
    <div className="flex items-center gap-2">
      {team.instagramUrl && (
        <a
          href={team.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${team.name} on Instagram`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ep-border text-ep-muted transition-colors hover:border-ep-blue hover:text-ep-blue"
        >
          <Instagram size={17} aria-hidden="true" />
        </a>
      )}
      {team.facebookUrl && (
        <a
          href={team.facebookUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${team.name} on Facebook`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ep-border text-ep-muted transition-colors hover:border-ep-blue hover:text-ep-blue"
        >
          <Facebook size={17} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

function CapacityBadge({ team }: { team: PartnerTeam }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        team.capacity === "taking_clients"
          ? "bg-ep-teal/10 text-ep-teal"
          : "bg-ep-amber/10 text-ep-amber"
      }`}
    >
      <CheckCircle2 size={13} aria-hidden="true" />
      {team.capacity === "taking_clients" ? "Taking new clients" : "Waitlist"}
    </span>
  );
}

function DetailList({ team }: { team: PartnerTeam }) {
  return (
    <dl className="space-y-2 text-sm text-ep-muted">
      <div className="flex items-center gap-2">
        <MapPin size={15} className="shrink-0 text-ep-blue" aria-hidden />
        <span>{team.location}</span>
      </div>
      <div className="flex items-center gap-2">
        <Globe2 size={15} className="shrink-0 text-ep-blue" aria-hidden />
        <span>{team.reach}</span>
      </div>
      <div className="flex items-center gap-2">
        <Users size={15} className="shrink-0 text-ep-blue" aria-hidden />
        <span>{team.activeClientsBand}</span>
      </div>
      <div className="flex items-center gap-2">
        <Star size={15} className="shrink-0 text-ep-amber" aria-hidden />
        <span>
          {team.ratingStatus === "collecting"
            ? "Collecting verified client reviews"
            : "Rated by verified clients"}
        </span>
      </div>
    </dl>
  );
}

function SpecialtyTags({ team }: { team: PartnerTeam }) {
  return (
    <div className="flex flex-wrap gap-2">
      {team.specialties.map((s) => (
        <span
          key={s}
          className="rounded-full border border-ep-border bg-ep-surface px-3 py-1 text-xs font-medium text-ep-navy"
        >
          {s}
        </span>
      ))}
    </div>
  );
}

function SampleCta({ team }: { team: PartnerTeam }) {
  return (
    <Link
      href={`/samples/request?team=${team.slug}#request`}
      className="btn-primary inline-flex cursor-pointer"
      data-cta="sample_request_team"
      data-team={team.slug}
    >
      Get a free sample from {team.name}
    </Link>
  );
}

const PRIVACY_NOTE = (
  <p className="text-xs text-ep-muted">
    Client names are never published — we protect our photographers&apos;
    businesses. Reviews appear only after verified, delivered orders.
  </p>
);

export function PartnerTeamCard({
  team,
  variant = "default",
  linkToProfile = false,
}: PartnerTeamCardProps) {
  const name = linkToProfile ? (
    <Link href={`/editors/${team.slug}`} className="hover:underline">{team.name}</Link>
  ) : team.name;
  if (variant === "spotlight") {
    return (
      <article id={team.slug} className="ep-proof-card scroll-mt-24 relative overflow-hidden p-6 sm:p-10">
        <span className="ep-label inline-flex items-center gap-1.5 text-ep-blue">
          <Award size={14} aria-hidden="true" />
          Editheraphy&apos;s founding studio
        </span>

        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          {/* Left: identity */}
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <LogoTile team={team} size="lg" />
              <div>
                <h3 className="text-2xl font-bold text-ep-navy">{name}</h3>
                <p className="mt-1 text-sm font-medium text-ep-teal">
                  Partner studio · {team.yearsActive}{" "}
                  {team.yearsActive === 1 ? "year" : "years"} with Editheraphy
                </p>
                {team.founder && (
                  <p className="mt-0.5 text-sm text-ep-muted">
                    Led by {team.founder}
                  </p>
                )}
              </div>
            </div>

            {team.tagline && (
              <p className="text-sm italic text-ep-muted">
                &ldquo;{team.tagline}&rdquo;
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <CapacityBadge team={team} />
              <SocialLinks team={team} />
            </div>

            <DetailList team={team} />
          </div>

          {/* Right: the case study */}
          <div className="flex flex-col gap-5">
            <p className="text-base leading-relaxed text-ep-navy">
              {team.story}
            </p>
            <SpecialtyTags team={team} />
            <div>
              <SampleCta team={team} />
            </div>
            {PRIVACY_NOTE}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article id={team.slug} className="ep-proof-card scroll-mt-24 flex h-full flex-col p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <LogoTile team={team} size="sm" />
          <div>
            <h3 className="text-xl font-bold text-ep-navy">{name}</h3>
            <p className="mt-1 text-sm font-medium text-ep-teal">
              Partner studio · {team.yearsActive}{" "}
              {team.yearsActive === 1 ? "year" : "years"} with Editheraphy
            </p>
          </div>
        </div>
        <CapacityBadge team={team} />
      </div>

      <p className="mt-4 text-sm leading-relaxed text-ep-muted">{team.story}</p>

      <div className="mt-5">
        <DetailList team={team} />
      </div>

      <div className="mt-5">
        <SpecialtyTags team={team} />
      </div>

      {(team.instagramUrl || team.facebookUrl) && (
        <div className="mt-5">
          <SocialLinks team={team} />
        </div>
      )}

      <div className="mt-auto space-y-4 pt-5">
        <SampleCta team={team} />
        {PRIVACY_NOTE}
      </div>
    </article>
  );
}
