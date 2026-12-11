import type { Metadata } from "next";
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

const SERVICE_GRADIENTS: Partial<
  Record<ServiceType, { before: string; after: string }>
> = {
  basic_edit: {
    before: "linear-gradient(135deg, #cbd5e1, #94a3b8)",
    after: "linear-gradient(135deg, #bfdbfe, #93c5fd)",
  },
  hdr_blend: {
    before: "linear-gradient(135deg, #e2e8f0, #94a3b8)",
    after: "linear-gradient(135deg, #a7f3d0, #6ee7b7)",
  },
  sky_replacement: {
    before: "linear-gradient(180deg, #94a3b8, #e2e8f0)",
    after: "linear-gradient(180deg, #3b82f6, #93c5fd)",
  },
};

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
        <div className="grid gap-6 sm:grid-cols-2">
          {ALL_SERVICES.map((type) => {
            const gradient = SERVICE_GRADIENTS[type];
            return (
              <article
                key={type}
                className="ep-proof-card overflow-hidden transition-shadow duration-200 hover:shadow-md"
              >
                {gradient ? (
                  <div className="flex h-24" aria-hidden="true">
                    <div
                      className="flex-1"
                      style={{ background: gradient.before }}
                    />
                    <div
                      className="flex-1"
                      style={{ background: gradient.after }}
                    />
                  </div>
                ) : (
                  <div
                    className="h-24 bg-gradient-to-r from-ep-surface to-ep-blue-50"
                    aria-hidden="true"
                  />
                )}
                <div className="p-6">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <h2 className="text-lg font-bold text-ep-navy">
                      {SERVICE_LABELS[type]}
                    </h2>
                    <div className="shrink-0 text-right">
                      <p className="font-bold text-ep-blue">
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
