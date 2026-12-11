import type { Metadata } from "next";
import Link from "next/link";
import {
  EyeOff,
  Sparkles,
  ShieldCheck,
  Repeat2,
  Wallet,
  MessagesSquare,
} from "lucide-react";
import { MarketingPage } from "@/components/layout/MarketingPage";
import { PartnerTeamCard } from "@/components/partners/PartnerTeamCard";
import { PARTNER_TEAMS, PARTNER_COMMISSION_PERCENT } from "@/lib/partners";

export const metadata: Metadata = {
  title: "Editing Teams — Editheraphy Productions",
  description:
    "Meet the vetted partner studios behind Editheraphy. Get matched with a dedicated real-estate photo editing team that learns your style — with a platform quality guarantee.",
};

const MATCHING_STEPS = [
  {
    title: "Pick a studio, send a free sample",
    body: "Share 3–5 RAW photos with the studio you like — or let us pick the one whose style and capacity best fit your work.",
  },
  {
    title: "Approve the edits",
    body: "The studio edits under an anonymous client code — never your name or contact details. Editheraphy QCs it, you review. Approve, and you're matched.",
  },
  {
    title: "Message your team directly",
    body: "Your orders route to your studio and you message them directly on Editheraphy for daily work — they still only know you by your client code.",
  },
  {
    title: "Covered when life happens",
    body: "If your studio is at capacity or on holiday, a backup partner edits against your saved style profile — your deadline never slips.",
  },
];

const PLATFORM_GUARANTEES = [
  {
    icon: EyeOff,
    title: "Your client list stays private",
    body: "We never publish photographer names, logos, or listings. Your competitors can't see who edits for you — and neither can ours.",
  },
  {
    icon: ShieldCheck,
    title: "One quality bar",
    body: "Every studio is vetted with the same standardized test set, and every delivery passes Editheraphy QC before it reaches you.",
  },
  {
    icon: Wallet,
    title: "One simple payment",
    body: "You always pay Editheraphy — one invoice, one point of accountability. We handle studio payouts transparently behind the scenes.",
  },
  {
    icon: MessagesSquare,
    title: "No communication gaps",
    body: "Structured order specs, English-language support, and saved style profiles mean nothing gets lost between you and your editors.",
  },
  {
    icon: Repeat2,
    title: "Continuity by design",
    body: "Style profiles per client mean a backup team can step in without your listings suddenly looking different.",
  },
  {
    icon: Sparkles,
    title: "AI-assisted, human-finished",
    body: "Our in-development AI tools (sky replacement, twilight drafts) speed the teams up — a human editor always finishes and signs off. Try the beta on the homepage.",
  },
];

export default function EditorsPage() {
  return (
    <MarketingPage
      eyebrow="Partner studios"
      title="Your own editing studio — without the hiring risk"
      description="Editheraphy is powered by a curated network of partner editing studios. You get a dedicated team that learns your style; we guarantee the quality, the deadline, and the backup plan."
    >
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ep-border bg-white p-5">
        <p className="font-semibold text-ep-navy">Edit real estate photos? Applications are open.</p>
        <Link href="/join/editor" className="btn-primary inline-flex">Apply as an editor</Link>
      </div>

      {/* Founding teams — featured studios get the larger Spotlight layout,
          the rest fall into the regular grid below. */}
      {(() => {
        const featured = PARTNER_TEAMS.filter((t) => t.featured);
        const rest = PARTNER_TEAMS.filter((t) => !t.featured);
        return (
          <div className="space-y-6">
            {featured.map((team) => (
              <PartnerTeamCard
                key={team.slug}
                team={team}
                variant="spotlight"
                linkToProfile
              />
            ))}
            {rest.length > 0 && (
              <div className="grid gap-6 md:grid-cols-2">
                {rest.map((team) => (
                  <PartnerTeamCard key={team.slug} team={team} linkToProfile />
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* How matching works */}
      <section className="mt-16">
        <p className="ep-label">How matching works</p>
        <h2 className="mt-2 text-2xl font-bold text-ep-navy">
          Approve the work before anyone is introduced
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ep-muted">
          Studios prove themselves on your real photos before any connection is
          made. Your identity is never shared with a studio — not before the
          match, and not after. They know you by an Editheraphy client code.
        </p>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {MATCHING_STEPS.map((step, i) => (
            <li key={step.title} className="ep-proof-card p-6">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ep-teal/10 text-sm font-bold text-ep-teal">
                {i + 1}
              </span>
              <h3 className="mt-3 font-bold text-ep-navy">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ep-muted">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row">
          <Link href="/samples/request" className="btn-primary cursor-pointer">
            Start with a free sample
          </Link>
          <Link href="/pricing" className="btn-outline cursor-pointer">
            See pricing
          </Link>
        </div>
        <p className="mt-4 text-xs text-ep-muted">
          Prices can vary slightly by studio seniority — the pricing page is
          always the floor, and any studio premium is shown before you order.
        </p>
      </section>

      {/* Platform guarantees */}
      <section className="mt-16">
        <p className="ep-label">The Editheraphy guarantee</p>
        <h2 className="mt-2 text-2xl font-bold text-ep-navy">
          What the platform does for you
        </h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_GUARANTEES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="ep-proof-card p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-ep-blue/10 text-ep-blue">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-bold text-ep-navy">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ep-muted">
                {body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Join as a team */}
      <section id="join" className="mt-16">
        <div className="ep-proof-card p-6 sm:p-10">
          <p className="ep-label">For editing teams</p>
          <h2 className="mt-2 text-2xl font-bold text-ep-navy">
            Apply as a solo editor or studio.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ep-muted">
            We bring the clients, the brand, the English-language client
            communication, invoicing, and guaranteed on-time payouts — you focus
            on editing. Editheraphy retains a {PARTNER_COMMISSION_PERCENT}%
            platform commission; your share and every order&apos;s numbers are
            always visible to you. Vetting starts with your portfolio and a
            standardized test set — no client exposure until you pass.
          </p>
          <div className="mt-8">
            <Link href="/join/editor" className="btn-primary inline-flex">Start application</Link>
          </div>
        </div>
      </section>
    </MarketingPage>
  );
}
