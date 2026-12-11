import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, Mail, Clock } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the Editheraphy team via WhatsApp or email.",
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="We're here to help"
        description="We typically respond within 2 hours during business hours (IST 9am–7pm). Orders are accepted 24/7."
      />

      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="space-y-4">
          <a
            href="https://wa.me/919686289456?text=Hi%2C%20I%27m%20interested%20in%20Editheraphy"
            target="_blank"
            rel="noopener noreferrer"
            className="ep-proof-card flex cursor-pointer items-center gap-4 p-5 transition-all duration-200 hover:border-ep-teal/40 hover:shadow-md"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-50">
              <MessageCircle
                className="h-6 w-6 text-green-600"
                aria-hidden="true"
              />
            </div>
            <div>
              <p className="font-semibold text-ep-navy">WhatsApp</p>
              <p className="text-sm text-ep-muted">
                Fastest response — ideal for quick questions
              </p>
            </div>
          </a>

          <a
            href="mailto:thebraincordservices@gmail.com"
            className="ep-proof-card flex cursor-pointer items-center gap-4 p-5 transition-all duration-200 hover:border-ep-teal/40 hover:shadow-md"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ep-blue-50">
              <Mail className="h-6 w-6 text-ep-blue" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-ep-navy">Email</p>
              <p className="text-sm text-ep-muted">
                thebraincordservices@gmail.com
              </p>
            </div>
          </a>

          <div className="ep-proof-card flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ep-teal/10">
              <Clock className="h-6 w-6 text-ep-teal" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-ep-navy">Business hours</p>
              <p className="text-sm text-ep-muted">
                Mon–Sat · 9:00 AM – 7:00 PM IST
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/order"
            className="btn-primary inline-flex cursor-pointer"
          >
            Place an order
          </Link>
        </div>
      </div>
    </>
  );
}
