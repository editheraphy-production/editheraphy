import { type FC } from "react";
import Link from "next/link";
import {
  SERVICE_LABELS,
  SERVICE_DESCRIPTIONS,
  SERVICE_PRICES_CENTS,
  SERVICE_UNITS,
  formatCents,
} from "@/lib/pricing";
import type { ServiceType } from "@/types";

const FEATURED: ServiceType[] = [
  "basic_edit",
  "hdr_blend",
  "sky_replacement",
  "twilight_conversion",
  "virtual_staging",
  "video_walkthrough",
];

export const ServicesOverview: FC = () => (
  <section className="py-20 bg-gray-50">
    <div className="max-w-6xl mx-auto px-6">
      <h2 className="text-3xl font-bold text-navy text-center mb-3">
        Every service your listings need
      </h2>
      <p className="text-gray-500 text-center mb-12 max-w-xl mx-auto">
        Professional edits delivered in 24 hours. Pay per image or save more
        with a monthly plan.
      </p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {FEATURED.map((type) => (
          <div
            key={type}
            className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-gray-900">
                {SERVICE_LABELS[type]}
              </h3>
              <span className="text-coral font-bold text-sm whitespace-nowrap ml-2">
                {formatCents(SERVICE_PRICES_CENTS[type])}{" "}
                <span className="text-gray-400 font-normal">
                  /{SERVICE_UNITS[type].replace("per ", "")}
                </span>
              </span>
            </div>
            <p className="text-gray-500 text-sm leading-relaxed">
              {SERVICE_DESCRIPTIONS[type]}
            </p>
          </div>
        ))}
      </div>

      <div className="text-center mt-10">
        <Link
          href="/services"
          className="text-teal font-semibold hover:underline"
        >
          View all services →
        </Link>
      </div>
    </div>
  </section>
);
