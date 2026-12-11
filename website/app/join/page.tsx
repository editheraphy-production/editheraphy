import type { Metadata } from "next";
import Link from "next/link";
import { Camera, Palette, ArrowRight } from "lucide-react";
import { MarketingShell } from "@/components/MarketingShell";
import { PageHero } from "@/components/layout/PageHero";

export const metadata: Metadata = { title: "Join Editheraphy" };

// Sets the expectation up front: one path is instant, the other is reviewed.
const PATHS = [
  {
    key: "photographer",
    icon: Camera,
    title: "I'm a photographer",
    blurb:
      "Send us your shoots and track every edit your team is working on. No approval needed — your portal opens straight away.",
    cta: "Create my account",
    href: "/join/photographer",
    timing: "Instant access",
    instant: true,
  },
  {
    key: "editor",
    icon: Palette,
    title: "I edit real estate photos",
    blurb:
      "Partner studios pick up assigned jobs, deliver files and raise invoices. We review every team before any client work reaches them.",
    cta: "Apply to join",
    href: "/editors#join",
    timing: "Reviewed first",
    instant: false,
  },
] as const;

export default function JoinPage() {
  return (
    <MarketingShell contentClassName="min-h-screen bg-ep-mint pt-20 pb-24 md:pb-12">
      <PageHero
        eyebrow="Join"
        title="How will you be working with us?"
        description="Pick the one that describes you — it decides what your account can do."
      />

      <div className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {PATHS.map((path) => {
            const Icon = path.icon;
            return (
              <Link
                key={path.key}
                href={path.href}
                className="group flex flex-col rounded-2xl border border-ep-border bg-white p-6 transition hover:border-ep-blue hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ep-mint text-ep-blue">
                  <Icon size={20} />
                </span>
                <span
                  className={`mt-4 inline-flex w-fit rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    path.instant
                      ? "bg-ep-mint text-ep-teal"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {path.timing}
                </span>
                <span className="mt-3 text-lg font-bold text-ep-navy">
                  {path.title}
                </span>
                <span className="mt-2 flex-1 text-sm leading-relaxed text-ep-muted">
                  {path.blurb}
                </span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ep-blue">
                  {path.cta}
                  <ArrowRight
                    size={14}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            );
          })}
        </div>

        <p className="mt-8 text-center text-sm text-ep-muted">
          Already have an account?{" "}
          <Link href="/signin" className="font-semibold text-ep-blue">
            Sign in
          </Link>
        </p>
      </div>
    </MarketingShell>
  );
}
