import { SAMPLE_OFFER } from "@/lib/sample-offer";
import type { Metadata } from "next";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import Link from "next/link";
import { MarketingPage } from "@/components/layout/MarketingPage";
import { Clock, ShieldCheck, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "About — Editheraphy Productions",
  description:
    "Managed real estate photo editing for US photographers — compare partner studios and try a sample.",
};

const values = [
  {
    icon: Users,
    title: "Dedicated editor team",
    body: "You choose a partner studio. Editheraphy coordinates editing, quality checks and delivery.",
  },
  {
    icon: Clock,
    title: "Plan your delivery",
    body: "Share your deadline, file count and editing requirements so we can confirm timing.",
  },
  {
    icon: ShieldCheck,
    title: "Listing requirements",
    body: "Send your listing system’s image specifications. Check your local rules for edits and disclosures before publishing.",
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
          Compare portfolios, try an edit on your own photos and share your style preferences with the studio you choose.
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
