import type { Metadata } from "next";
import Link from "next/link";
import { Check, Mail } from "lucide-react";
import {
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
  description:
    "Transparent per-image pricing and monthly subscription plans. Starting at $0.99/image — no hidden fees.",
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

const plans = [
  {
    name: "Starter",
    price: 299,
    description: "For part-time photographers",
    features: [
      "350 basic edits / month",
      "24-hour turnaround",
      "Consistent editor team",
      "Email & WhatsApp support",
    ],
    highlight: false,
  },
  {
    name: "Pro",
    price: 599,
    description: "For full-time photographers",
    features: [
      "800 basic edits / month",
      "100 HDR blends / month",
      "24-hour turnaround",
      "Priority queue",
      "Dedicated editor",
      "Style preference profile",
    ],
    highlight: true,
  },
  {
    name: "Agency",
    price: 999,
    description: "For studios and teams",
    features: [
      "Unlimited basic edits",
      "Priority queue always",
      "Dedicated editor team",
      "Style guide onboarding",
      "Slack / WhatsApp direct line",
    ],
    highlight: false,
  },
];

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title="Transparent, per-image pricing"
        description="Pay as you go today — subscription plans are coming soon. Every price below comes from our live order form; no hidden fees."
      >
        <OrderTrustBadges />
      </PageHero>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <section className="mb-16">
          <h2 className="text-xl font-bold text-ep-navy">Pay-as-you-go</h2>
          <p className="mt-1 text-sm text-ep-muted">
            Order exactly what each listing needs — billed per image or room.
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
                      {formatCents(SERVICE_PRICES_CENTS[type])}{" "}
                      <span className="font-normal text-ep-muted">
                        / {SERVICE_UNITS[type].replace("per ", "")}
                      </span>
                    </td>
                    <td className="hidden px-6 py-4 text-right text-ep-muted sm:table-cell">
                      {type === "virtual_staging" ||
                      type === "video_walkthrough"
                        ? "48 hr"
                        : "24 hr"}
                    </td>
                  </tr>
                ))}
                <tr className="bg-amber-50/80">
                  <td className="px-6 py-4 font-medium text-ep-navy">
                    Rush delivery add-on
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-ep-amber">
                    +50%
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
            Monthly subscription plans
          </h2>
          <p className="mt-1 text-sm text-ep-muted">
            Save up to 35% vs. pay-as-you-go when subscriptions launch.
          </p>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col rounded-xl border p-6 ${
                  plan.highlight
                    ? "border-ep-teal bg-ep-teal/5 shadow-lg ring-1 ring-ep-teal/20"
                    : "border-ep-border bg-white"
                }`}
              >
                {plan.highlight && (
                  <span className="mb-3 self-start rounded-full bg-ep-teal/15 px-2 py-0.5 text-xs font-bold text-ep-teal">
                    Most popular
                  </span>
                )}
                <h3 className="text-xl font-bold text-ep-navy">{plan.name}</h3>
                <p className="mt-1 text-sm text-ep-muted">{plan.description}</p>
                <p className="mb-6 mt-4 text-3xl font-bold text-ep-navy">
                  ${plan.price}
                  <span className="text-base font-normal text-ep-muted">
                    /mo
                  </span>
                </p>
                <ul className="mb-8 flex-1 space-y-2">
                  {plan.features.map((f) => (
                    <li
                      key={f}
                      className="flex items-start gap-2 text-sm text-ep-muted"
                    >
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-ep-teal"
                        aria-hidden="true"
                      />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={plan.name === "Agency" ? "/contact" : "/#get-started"}
                  className={`block cursor-pointer rounded-lg py-2.5 text-center text-sm font-semibold transition-colors ${
                    plan.highlight
                      ? "bg-ep-cta text-white hover:brightness-105"
                      : "border border-ep-border text-ep-navy hover:bg-ep-surface"
                  }`}
                >
                  {plan.name === "Agency" ? "Join waitlist" : "Join waitlist"}
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-ep-muted">
            <Mail size={14} aria-hidden="true" />
            Subscriptions launching soon — use pay-as-you-go or request a free
            sample edit today.
          </p>
        </section>
      </div>
    </>
  );
}
