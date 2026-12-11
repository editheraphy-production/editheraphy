import type { Metadata } from "next";
import Link from "next/link";
import {
  RUSH_MULTIPLIER,
  SERVICE_LABELS,
  SERVICE_PRICES_CENTS,
  SERVICE_UNITS,
  formatCents,
} from "@/lib/pricing";
import type { ServiceType } from "@/types";
import { PageHero } from "@/components/layout/PageHero";
import { OrderTrustBadges } from "@/components/order/OrderTrust";

export const metadata: Metadata = {
  title: "Pricing",
  description: `Pay-as-you-go real estate photo editing. HDR blending is ${formatCents(SERVICE_PRICES_CENTS.hdr_blend)} per finished image.`,
};

const PAYG_SERVICES: ServiceType[] = [
  "basic_edit",
  "hdr_blend",
  "sky_replacement",
  "twilight_conversion",
  "virtual_staging",
  "video_walkthrough",
  "drone_edit",
];

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title="Transparent, per-image pricing"
        description={`Get MLS-ready HDR blends for ${formatCents(SERVICE_PRICES_CENTS.hdr_blend)} per finished image with 24-hour standard delivery.`}
      >
        <OrderTrustBadges />
      </PageHero>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <section className="mb-16">
          <h2 className="text-xl font-bold text-ep-navy">Pay-as-you-go</h2>
          <p className="mt-1 text-sm text-ep-muted">
            Prices are in USD and billed per finished image or room.
          </p>
          <div className="mt-6 overflow-hidden rounded-xl border border-ep-border bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="border-b border-ep-border bg-ep-surface">
                <tr>
                  <th className="px-6 py-3 text-left font-medium text-ep-muted">
                    Service
                  </th>
                  <th className="px-6 py-3 text-right font-medium text-ep-muted">
                    Price
                  </th>
                  <th className="hidden px-6 py-3 text-right font-medium text-ep-muted sm:table-cell">
                    Turnaround
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ep-border">
                {PAYG_SERVICES.map((type) => (
                  <tr
                    key={type}
                    className="transition-colors hover:bg-ep-surface/80"
                  >
                    <td className="px-6 py-4 font-medium text-ep-navy">
                      {SERVICE_LABELS[type]}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-ep-blue">
                      {type === "video_walkthrough" ? "Coming soon" : (
                        <>
                          {formatCents(SERVICE_PRICES_CENTS[type])}{" "}
                          <span className="font-normal text-ep-muted">/ {SERVICE_UNITS[type].replace("per ", "")}</span>
                        </>
                      )}
                    </td>
                    <td className="hidden px-6 py-4 text-right text-ep-muted sm:table-cell">
                      {type === "video_walkthrough" ? "—" : type === "virtual_staging" ? "48 hr" : "24 hr"}
                    </td>
                  </tr>
                ))}
                <tr className="bg-amber-50/80">
                  <td className="px-6 py-4 font-medium text-ep-navy">
                    Rush delivery add-on
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-ep-amber">
                    +{Math.round((RUSH_MULTIPLIER - 1) * 100)}%
                  </td>
                  <td className="hidden px-6 py-4 text-right text-ep-muted sm:table-cell">
                    6–8 hr
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-6 text-center">
            <Link
              href="/order"
              className="btn-primary inline-flex cursor-pointer"
            >
              Start an order
            </Link>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ep-navy">
            Pricing for recurring shoots
          </h2>
          <p className="mt-1 text-sm text-ep-muted">
            Contact us for a quote based on your monthly editing volume.
          </p>
          <Link href="/contact" className="mt-4 inline-block font-semibold text-ep-blue">
            Request a volume quote
          </Link>
        </section>
      </div>
    </>
  );
}
