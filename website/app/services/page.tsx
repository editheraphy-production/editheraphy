import type { Metadata } from "next";
import { Clapperboard, MoveHorizontal } from "lucide-react";
import { BeforeAfterSlider } from "@/components/ui/BeforeAfterSlider";
import Link from "next/link";
import {
  SERVICE_LABELS,
  SERVICE_DESCRIPTIONS,
  SERVICE_PRICES_CENTS,
  SERVICE_UNITS,
  formatCents,
  VIDEO_WALKTHROUGH_LAUNCH_COPY,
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

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="MLS-ready editing, every listing"
        description="Explore our editing services and drag the sliders to compare the original photos with the finished edits."
      >
        <OrderTrustBadges />
      </PageHero>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
          {ALL_SERVICES.map((type) => {
            const example = SERVICE_EXAMPLES[type];
            const comingSoon = type === "video_walkthrough";
            return (
              <article
                key={type}
                className="ep-proof-card flex min-w-0 flex-col overflow-hidden transition-shadow duration-200 hover:shadow-lg"
              >
                <div className="flex-1 p-4 sm:p-6">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <h2 className="min-w-0 text-base font-bold sm:text-lg text-ep-navy">
                      {SERVICE_LABELS[type]}
                    </h2>
                    {comingSoon ? (
                      <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">Coming soon</span>
                    ) : (
                      <div className="shrink-0 text-right">
                        <p className="whitespace-nowrap font-bold tabular-nums text-ep-blue">{formatCents(SERVICE_PRICES_CENTS[type])}</p>
                        <p className="text-xs text-ep-muted">{SERVICE_UNITS[type]}</p>
                      </div>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-ep-muted">
                    {comingSoon
                      ? VIDEO_WALKTHROUGH_LAUNCH_COPY
                      : SERVICE_DESCRIPTIONS[type]}
                  </p>
                </div>
                {example && (
                  <figure className="mx-4 mb-4 sm:mx-6 sm:mb-6">
                    <BeforeAfterSlider
                      beforeSrc={`/images/before-after/${example}-before.jpg`}
                      afterSrc={`/images/before-after/${example}-after.jpg`}
                      beforeAlt={`${SERVICE_LABELS[type]} before editing`}
                      afterAlt={`${SERVICE_LABELS[type]} after editing`}
                      label={`Compare ${SERVICE_LABELS[type]} before and after`}
                      className="aspect-[16/10]"
                    />
                    <figcaption className="mt-2 flex items-center justify-center gap-2 text-xs text-ep-muted">
                      <MoveHorizontal size={14} aria-hidden="true" /> Drag to compare
                    </figcaption>
                  </figure>
                )}
                {comingSoon && (
                  <div aria-hidden="true" className="mx-4 mb-4 grid min-h-24 place-items-center rounded-xl bg-gradient-to-br from-ep-mint to-ep-blue-50 text-ep-teal sm:mx-6 sm:mb-6">
                    <Clapperboard size={28} />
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
