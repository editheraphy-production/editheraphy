import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  SERVICE_LABELS,
  SERVICE_DESCRIPTIONS,
  SERVICE_PRICES_CENTS,
  SERVICE_UNITS,
  formatCents,
} from "@/lib/pricing";
import type { ServiceType } from "@/types";
import { PageHero } from "@/components/layout/PageHero";
import { OrderTrustBadges } from "@/components/order/OrderTrust";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Full list of real estate photo and video editing services. HDR, sky replacement, virtual staging, twilight conversion and more.",
};

const ALL_SERVICES: ServiceType[] = [
  "basic_edit",
  "hdr_blend",
  "sky_replacement",
  "twilight_conversion",
  "virtual_staging",
  "video_walkthrough",
  "drone_edit",
];

const SERVICE_EXAMPLES: Partial<Record<ServiceType, string>> = {
  basic_edit: "single-exposure",
  hdr_blend: "multiple-exposure",
  sky_replacement: "sky-replacement",
  twilight_conversion: "twilight",
  virtual_staging: "virtual-staging",
};

const EXAMPLE_VIEWS = [
  { key: "before", label: "Before" },
  { key: "after", label: "After" },
] as const;

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="MLS-ready editing, every listing"
        description="Every service delivers within 24 hours. Rush delivery available at checkout (+50%)."
      >
        <OrderTrustBadges />
      </PageHero>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
          {ALL_SERVICES.map((type) => {
            const example = SERVICE_EXAMPLES[type];
            return (
              <article
                key={type}
                className="ep-proof-card flex min-w-0 flex-col overflow-hidden transition-shadow duration-200 hover:shadow-md"
              >
                <div className="flex-1 p-4 sm:p-6">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <h2 className="min-w-0 text-base font-bold sm:text-lg text-ep-navy">
                      {SERVICE_LABELS[type]}
                    </h2>
                    <div className="shrink-0 text-right">
                      <p className="whitespace-nowrap font-bold tabular-nums text-ep-blue">
                        {formatCents(SERVICE_PRICES_CENTS[type])}
                      </p>
                      <p className="text-xs text-ep-muted">
                        {SERVICE_UNITS[type]}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-ep-muted">
                    {SERVICE_DESCRIPTIONS[type]}
                  </p>
                </div>
                {example && (
                  <div className="grid grid-cols-2 gap-px border-t border-ep-border bg-ep-border">
                    {EXAMPLE_VIEWS.map(({ key, label }) => (
                      <figure key={key} className="relative aspect-[4/3] overflow-hidden bg-ep-surface">
                        <Image
                          src={`/images/before-after/${example}-${key}.jpg`}
                          alt={`${SERVICE_LABELS[type]} example ${key} editing`}
                          fill
                          sizes="(min-width: 1024px) 238px, (min-width: 640px) 25vw, calc(50vw - 16px)"
                          className="object-cover"
                        />
                        <figcaption className="absolute bottom-2 left-2 rounded bg-ep-navy px-2 py-1 text-xs font-medium text-white">
                          {label}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <div className="ep-proof-card mt-12 p-6">
          <h3 className="font-semibold text-ep-navy">Rush delivery</h3>
          <p className="mt-2 text-sm text-ep-muted">
            Need files in 6–8 hours instead of 24? Add rush delivery at checkout
            for an additional 50% on your order total.
          </p>
          <Link
            href="/order"
            className="btn-primary mt-4 inline-flex cursor-pointer"
          >
            Place an order
          </Link>
        </div>
      </div>
    </>
  );
}
