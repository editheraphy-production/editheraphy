import { SAMPLE_OFFER } from "@/lib/sample-offer";
import type { Metadata } from "next";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import Link from "next/link";
import { ArrowRight, Check, Clock3 } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { OrderTrustBadges } from "@/components/order/OrderTrust";
import { RUSH_MULTIPLIER, SERVICE_LABELS, SERVICE_PRICES_CENTS, SERVICE_UNITS, formatCents } from "@/lib/pricing";
import type { ServiceType } from "@/types";

const hdrPrice = formatCents(SERVICE_PRICES_CENTS.hdr_blend);

export const metadata: Metadata = {
  title: "Pricing",
  description: `Pay-as-you-go real estate photo editing. HDR blending is ${hdrPrice} per finished image.`,
};

const payAsYouGo: ServiceType[] = [
  "basic_edit", "hdr_blend", "sky_replacement", "twilight_conversion", "virtual_staging", "drone_edit",
];

const options = [
  {
    name: "Pay as you go", price: hdrPrice, unit: "USD per HDR image",
    features: ["Mix and match edits by service", "JPEG photo delivery", "Confirm timing for each shoot"],
    href: "/order", action: "Start an order", featured: true,
  },
  {
    name: "Recurring shoots", price: "Custom quote", unit: "based on monthly editing volume",
    features: ["Pricing based on your shoot volume", "Discuss your preferred editing style", "Plan your turnaround with our team"],
    href: "/contact", action: "Request a volume quote", featured: false,
  },
];

export default function PricingPage() {
  return (
    <>
      <PageHero eyebrow="Pricing" title="Real estate editing, priced by the image"
        description="Order individual edits as you need them or request a quote for recurring shoots.">
        <OrderTrustBadges />
      </PageHero>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <section aria-label="Pricing options" className="grid gap-5 md:grid-cols-2">
          {options.map(({ name, price, unit, features, href, action, featured }) => (
            <article key={name} className={`flex flex-col rounded-3xl border p-6 shadow-sm sm:p-8 ${featured ? "border-ep-blue/40 bg-ep-blue-50 shadow-blue-200/40" : "border-ep-border bg-white"}`}>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-bold text-ep-navy">{name}</h2>
                {featured && <span className="rounded-full bg-ep-blue px-3 py-1 text-xs font-bold text-white">Most Popular</span>}
              </div>
              <p className="mt-5 text-4xl font-extrabold tracking-tight text-ep-navy">{price}</p>
              <p className="mt-1 text-sm text-ep-muted">{unit}</p>
              <ul className="my-6 flex-1 space-y-3 text-sm text-ep-navy">
                {features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check size={17} className="mt-0.5 shrink-0 text-ep-teal" aria-hidden="true" /> {feature}
                  </li>
                ))}
              </ul>
              <Link href={href} className={`${featured ? "btn-primary" : "btn-outline"} inline-flex w-fit items-center gap-2`}>
                {action} <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </section>

        <section className="mt-12" aria-labelledby="price-list-title">
          <h2 id="price-list-title" className="text-2xl font-bold text-ep-navy">Price by service</h2>
          <p className="mt-2 text-sm text-ep-muted">All prices are in USD.</p>
          <ul className="mt-5 divide-y divide-ep-border overflow-hidden rounded-2xl border border-ep-border bg-white shadow-sm">
            {payAsYouGo.map((type) => (
              <li key={type} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-4 sm:px-6">
                <span className="font-semibold text-ep-navy">{SERVICE_LABELS[type]}</span>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="text-ep-muted">{type === "virtual_staging" ? "48 hr target" : "24 hr target"}</span>
                  <span className="font-bold text-ep-blue">{formatCents(SERVICE_PRICES_CENTS[type])} <span className="font-normal text-ep-muted">{SERVICE_UNITS[type]}</span></span>
                </div>
              </li>
            ))}
            <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
              <span className="font-semibold text-ep-navy">Real Estate Video Editing</span>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">Launching soon</span>
            </li>
          </ul>
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-ep-border bg-ep-surface p-4 text-sm text-ep-navy">
            <Clock3 size={18} className="shrink-0 text-ep-blue" aria-hidden="true" />
            <p><strong>Rush delivery</strong> adds {Math.round((RUSH_MULTIPLIER - 1) * 100)}% at checkout for a 6–8 hour target. Confirm timing for your job before ordering.</p>
          </div>
        </section>
        <div className="mt-8 text-center">
          <p className="font-semibold text-ep-navy">{SAMPLE_OFFER}</p>
          <SampleJourneyLink href="/samples/request#request" className="btn-outline mt-4 inline-flex">
            Request a free sample
          </SampleJourneyLink>
        </div>
      </div>
    </>
  );
}
