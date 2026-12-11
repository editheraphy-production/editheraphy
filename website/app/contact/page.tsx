import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import {
  BUSINESS_ADDRESS,
  BUSINESS_EMAIL,
  BUSINESS_PHONE,
  BUSINESS_WHATSAPP_URL,
  PARENT_COMPANY_URL,
} from "@/lib/business-contact";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Editheraphy in Kumta, Karnataka by phone, WhatsApp or email.",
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
            href={`${BUSINESS_WHATSAPP_URL}?text=${encodeURIComponent("Hi, I’m interested in Editheraphy")}`}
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
                Message the Editheraphy team
              </p>
            </div>
          </a>

          <a
            href={`mailto:${BUSINESS_EMAIL}`}
            className="ep-proof-card flex cursor-pointer items-center gap-4 p-5 transition-all duration-200 hover:border-ep-teal/40 hover:shadow-md"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ep-blue-50">
              <Mail className="h-6 w-6 text-ep-blue" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-ep-navy">Email</p>
              <p className="text-sm text-ep-muted">
                {BUSINESS_EMAIL}
              </p>
            </div>
          </a>

          <a
            href={`tel:${BUSINESS_PHONE}`}
            className="ep-proof-card flex items-center gap-4 p-5 transition-all duration-200 hover:border-ep-teal/40 hover:shadow-md"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ep-blue-50">
              <Phone className="h-6 w-6 text-ep-blue" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-ep-navy">Call us</p>
              <p className="text-sm text-ep-muted">{BUSINESS_PHONE}</p>
            </div>
          </a>

          <div className="ep-proof-card flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ep-blue-50">
              <MapPin className="h-6 w-6 text-ep-blue" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-ep-navy">Business address</p>
              <address className="text-sm not-italic text-ep-muted">{BUSINESS_ADDRESS}</address>
            </div>
          </div>

          <div className="ep-proof-card flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ep-teal/10">
              <Clock className="h-6 w-6 text-ep-teal" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-ep-navy">Business hours</p>
              <p className="text-sm text-ep-muted">
                Mon–Sat · 9:00 AM – 7:00 PM IST for general inquiries
              </p>
              <p className="mt-1 text-sm text-ep-muted">Once you choose an editing team, your editors adapt their working schedule to your local time zone.</p>
            </div>
          </div>
        </div>

        <section className="ep-proof-card mt-8 border-ep-blue/20 bg-ep-blue-50 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-ep-navy">Need a website or help with digital marketing?</h2>
          <p className="mt-2 text-sm leading-relaxed text-ep-muted">
            Editheraphy is a product of TheBrainCord. Its team builds websites and
            provides digital marketing support for real estate agents, brokerages,
            and other businesses.
          </p>
          <a
            href={PARENT_COMPANY_URL}
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-ep-blue underline underline-offset-4"
          >
            Explore TheBrainCord’s services <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </section>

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
