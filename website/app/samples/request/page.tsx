import { SAMPLE_OFFER, SAMPLE_HDR } from "@/lib/sample-offer";
import { initialSampleChoice } from "@/lib/sample-choice";
import type { Metadata } from "next";
import { EyeOff, Send, UserCheck, MessagesSquare } from "lucide-react";
import { MarketingPage } from "@/components/layout/MarketingPage";
import { SampleRequestForm } from "@/components/samples/SampleRequestForm";
import { publicStudios } from "@/lib/public-studios";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Free Real Estate Photo Editing Sample — Pick Your Studio",
  description: SAMPLE_OFFER,
  alternates: { canonical: "/samples/request" },
  openGraph: {
    title: "Get a free edited sample from a vetted editing studio",
    description: SAMPLE_OFFER,
    url: `${SITE_URL}/samples/request`,
    type: "website",
  },
};

const STEPS = [
  {
    icon: Send,
    title: "Pick a studio & send photos",
    body: "Choose a partner studio — or let us match you — and share a link to your source files.",
  },
  {
    icon: EyeOff,
    title: "Edited anonymously",
    body: "The studio sees an anonymous client code, never your name or contact details.",
  },
  {
    icon: UserCheck,
    title: "You approve",
    body: "Editheraphy QCs the edit and sends it to you. Approve and you're matched.",
  },
  {
    icon: MessagesSquare,
    title: "Work together daily",
    body: "Message your studio directly on Editheraphy for every shoot — same team, same look.",
  },
];

const FAQS = [
  {
    q: "Is the sample really free?",
    a: SAMPLE_OFFER,
  },
  {
    q: "How do HDR brackets count?",
    a: SAMPLE_HDR,
  },
  {
    q: "Will the editing studio see who I am?",
    a: "No. Studios only ever see an anonymous client code. Your name, email, phone and business stay with Editheraphy — even after you're matched.",
  },
  {
    q: "Can I talk to my editors directly?",
    a: "Yes. Once you approve a sample, you can message your studio directly through Editheraphy for day-to-day instructions and revisions.",
  },
  {
    q: "What if my chosen studio is busy?",
    a: "We record your preference. The owner confirms availability and handles assignment.",
  },
];

export default async function SampleRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ team?: string }>;
}) {
  const { team } = await searchParams;
  const teams = (await publicStudios())
    .filter((studio) => studio.acceptsSamples)
    .map(({ slug, display_name }) => ({ slug, name: display_name }));
  const defaultTeam = initialSampleChoice(team, teams);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: "Free real estate photo editing sample",
      serviceType: "Real estate photo editing",
      provider: {
        "@type": "Organization",
        name: "Editheraphy Productions",
        url: SITE_URL,
      },
      areaServed: "US",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        description: SAMPLE_OFFER,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  return (
    <MarketingPage
      eyebrow="Free editing sample"
      title="Try a dedicated editing studio on your own photos — free"
      description={SAMPLE_OFFER}
      backHref="/editors"
      backLabel="Meet the studios"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="ep-proof-card p-5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ep-teal/10 text-ep-teal">
              <Icon size={18} aria-hidden />
            </span>
            <h2 className="mt-3 text-sm font-bold text-ep-navy">
              {i + 1}. {title}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ep-muted">{body}</p>
          </li>
        ))}
      </ol>

      <section id="request" className="ep-proof-card mt-10 p-6 sm:p-10">
        <h2 className="text-2xl font-bold text-ep-navy">
          Request your free sample
        </h2>
        <p className="mt-2 text-sm text-ep-muted">
          {SAMPLE_OFFER}
        </p>
        <div className="mt-8">
          {!defaultTeam && (
            <p className="mb-4 text-sm text-ep-muted">This studio is currently unavailable for samples. Choose another studio or select Help me find a team.</p>
          )}
          <SampleRequestForm key={defaultTeam} teams={teams} defaultTeam={defaultTeam} />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold text-ep-navy">Questions</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2">
          {FAQS.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold text-ep-navy">{f.q}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-ep-muted">
                {f.a}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </MarketingPage>
  );
}
