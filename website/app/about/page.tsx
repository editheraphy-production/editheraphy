import { SAMPLE_OFFER } from "@/lib/sample-offer";
import type { Metadata } from "next";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import Link from "next/link";
import { MarketingPage } from "@/components/layout/MarketingPage";
import { Clock, ShieldCheck, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "About — Editheraphy Productions",
  description:
    "Managed real estate photo editing for US photographers — India-based team, 24-hour MLS-ready delivery.",
};

const values = [
  {
    icon: Users,
    title: "Dedicated editor team",
    body: "You work with a consistent India-based editing team managed by Editheraphy — not a freelancer marketplace. We learn your style and property types over time.",
  },
  {
    icon: Clock,
    title: "Overnight by design",
    body: "Upload before bed (US evening). Our editors work through the Indian morning. Download MLS-ready files before your next shoot day.",
  },
  {
    icon: ShieldCheck,
    title: "MLS-ready is the baseline",
    body: "Every delivery is sized, compressed, and colour-graded to MLS specs — ready to upload to the listing without a second pass.",
  },
];

export default function AboutPage() {
  return (
    <MarketingPage
      eyebrow="About us"
      title="Built for photographers who shoot volume"
      description="Editheraphy Productions is a managed real estate photo and video editing service for US photographers. We handle the backlog so you can focus on shooting."
    >
      <div className="prose prose-slate max-w-none">
        <p className="text-base leading-relaxed text-ep-muted">
          Real estate photography is a volume game. The more shoots you book,
          the more editing piles up — and editing is what caps your income. We
          built Editheraphy as a structured managed service: transparent
          per-image pricing, a 24-hour SLA, and overnight turnaround that uses
          the India–US timezone gap in your favour.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {values.map(({ icon: Icon, title, body }) => (
          <div key={title} className="ep-proof-card p-6">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-ep-teal/10 text-ep-teal">
              <Icon size={20} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-ep-navy">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ep-muted">{body}</p>
          </div>
        ))}
      </div>

      <div className="ep-proof-card mt-12 p-8 text-center">
        <h2 className="text-xl font-bold text-ep-navy">
          Ready to clear your backlog?
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ep-muted">
          {SAMPLE_OFFER}
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <SampleJourneyLink href="/samples/request#request" className="btn-primary cursor-pointer">
            Free sample edit
          </SampleJourneyLink>
          <Link href="/order" className="btn-outline cursor-pointer">
            Place an order
          </Link>
        </div>
      </div>
    </MarketingPage>
  );
}
