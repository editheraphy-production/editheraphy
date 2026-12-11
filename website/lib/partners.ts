// Founding partner editing studios shown on /editors. Static by design for
// Phase 0 (see docs/growth/editheraphy/partner-network-plan.md) — moves to a
// partner_teams table in Phase 2. Client identities are NEVER stored or shown
// here: counts are bands, reviews will be verified + first-name-only.

export interface PartnerTeam {
  slug: string;
  name: string;
  yearsActive: number;
  location: string;
  reach: string;
  activeClientsBand: string;
  specialties: string[];
  story: string;
  capacity: "taking_clients" | "waitlist";
  ratingStatus: "collecting" | "rated";
  // Spotlight fields (optional). A `featured` team renders in the larger
  // Spotlight layout above the regular grid on /editors.
  featured?: boolean;
  founder?: string;
  tagline?: string;
  // Logos live in public/images/partners/ (both designed for a dark ground —
  // the card renders them on a navy tile). Real social handles are filled in
  // per team as the client confirms them; leave undefined to hide the icon.
  logoUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
}

export const PARTNER_TEAMS: PartnerTeam[] = [
  {
    slug: "creative-estates",
    name: "Creative Estates",
    yearsActive: 4,
    location: "Kumta, Karnataka (IST)",
    reach: "Clients in the USA, UK, and Australia",
    activeClientsBand: "15+ active photographer clients",
    specialties: [
      "HDR bracket blending",
      "Sky replacement",
      "Twilight conversion",
      "MLS-ready listing sets",
    ],
    story:
      "Editheraphy's founding studio and first production partner. Over four years, C. Jeevan's team has turned volume shooters' overnight RAW drops into MLS-ready sets — routinely handling hundreds of images a week without the colour drifting from one listing to the next. Their edge is process, not shortcuts: a tight in-house team, a documented style sheet for every photographer, and a two-pass quality check before anything leaves the studio, so a client's fortieth order looks like their first. Editheraphy's AI-assisted workflow now speeds up the repetitive parts — bracket prep, sky and twilight drafts — but every frame is finished and signed off by a human editor on their team.",
    capacity: "taking_clients",
    ratingStatus: "collecting",
    featured: true,
    founder: "C. Jeevan",
    tagline: "The capture is yours, the beautification is ours.",
    logoUrl: "/images/partners/creative-estates-logo.jpg",
    instagramUrl:
      "https://www.instagram.com/creativezestates?igsi=cjA1eXpicGVsbHk0",
    facebookUrl: "https://www.facebook.com/share/1CF6nLZDKb/",
  },
  {
    slug: "sunlight-designings",
    name: "Sunlight Designings",
    yearsActive: 2,
    location: "Kumta, Karnataka (IST)",
    reach: "International client base",
    activeClientsBand: "5–15 active photographer clients",
    specialties: [
      "Interior brightening",
      "Object & clutter removal",
      "Virtual twilight",
      "Grass and lawn repair",
    ],
    story:
      "A younger studio that has built its name on fast, natural-looking interior work. Quick to respond, disciplined about matching a photographer's existing look, and comfortable at volume — clutter removal, interior brightening, and virtual twilight are their day-to-day. Editheraphy's AI tools help them keep turnaround tight; a human editor always makes the final call.",
    capacity: "taking_clients",
    ratingStatus: "collecting",
    tagline: "Perfect photos, lightning fast.",
    logoUrl: "/images/partners/sunlight-designings-logo.jpg",
    // Placeholder: Sunlight's own handles are not confirmed yet, so both socials
    // point at Creative Estates for now (owner decision, 2026-08-29). Swap these
    // for Sunlight's real URLs here AND in
    // infra/supabase/tbc-platform/09-editheraphy-partners-seed.sql when known.
    instagramUrl:
      "https://www.instagram.com/creativezestates?igsi=cjA1eXpicGVsbHk0",
    facebookUrl: "https://www.facebook.com/share/1CF6nLZDKb/",
  },
];

export const PARTNER_COMMISSION_PERCENT = 20;
