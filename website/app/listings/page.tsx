import type { Metadata } from "next";
import Link from "next/link";
import { createServiceClient } from "@/lib/supabase-server";
import { MarketingShell } from "@/components/MarketingShell";
import { ListingCard } from "@/components/listings/ListingCard";
import { Check, ArrowUpRight } from "lucide-react";
import { BUSINESS_EMAIL } from "@/lib/business-contact";
import type { PropertyListing } from "@/types";

export const metadata: Metadata = {
  title: "Property Listings",
  description:
    "Showcase homes for sale with professionally edited listing photography.",
};

export const revalidate = 3600;

export default async function ListingsPage() {
  let listings: PropertyListing[] = [];
  try {
    const db = createServiceClient();
    const { data } = await db
      .from("edi_property_listings")
      .select("*, edi_property_listing_media(*)")
      .eq("status", "published")
      .order("published_at", { ascending: false });
    listings = (data as PropertyListing[]) ?? [];
  } catch {
    // DB not configured
  }

  return (
    <MarketingShell>
      <div className="max-w-6xl mx-auto px-6 py-12">
        <h1 className="text-4xl font-bold text-navy mb-3">Featured Listings</h1>
        <p className="text-gray-500 mb-10 max-w-2xl">
          Properties marketed with Editheraphy-edited photography. Agents and
          photographers can publish showcase pages for their active listings.
        </p>

        {listings.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-12 text-center">
            <p className="text-gray-600 mb-4">No published listings yet.</p>
            <Link
              href="/contact"
              className="text-teal font-semibold hover:underline"
            >
              Contact us to feature your listing
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}

        <section aria-labelledby="website-services" className="mt-12 grid gap-7 rounded-3xl border border-ep-border bg-ep-blue-50 p-6 shadow-sm sm:p-9 md:grid-cols-2">
          <div>
            <h2 id="website-services" className="text-2xl font-bold tracking-tight text-ep-navy sm:text-3xl">Website Design &amp; Maintenance</h2>
            <p className="mt-3 text-ep-muted">Launch an affordable website with TheBrainCord. We help real estate agents present their listings and new real estate photographers turn a portfolio into client inquiries.</p>
            <a href={`mailto:${BUSINESS_EMAIL}?subject=Website%20design%20and%20maintenance%20quote`}
              className="btn-primary mt-5 inline-flex items-center gap-2">Get a website quote <ArrowUpRight size={17} aria-hidden="true" /></a>
          </div>
          <ul className="grid content-center gap-3 text-sm text-ep-navy">
            {["Mobile-friendly listing and portfolio pages", "Clear inquiry forms for buyers and photography clients", "Search-friendly pages and straightforward updates", "Ongoing maintenance for listing, content, and site changes"].map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5"><Check size={18} aria-hidden="true" className="shrink-0 text-ep-teal" />{benefit}</li>
            ))}
          </ul>
        </section>

        <div className="mt-16 rounded-2xl bg-navy text-white p-8 text-center">
          <h2 className="text-2xl font-bold mb-2">
            Need edits for your next listing?
          </h2>
          <p className="text-white/70 mb-6">
            Order MLS-ready photo edits or try our AI sky and twilight tools
            first.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Link
              href="/order"
              className="bg-coral text-white font-semibold px-6 py-3 rounded-lg hover:bg-coral/90"
            >
              Place an order
            </Link>
            <Link
              href="/#try-the-editor"
              className="border border-white/30 font-semibold px-6 py-3 rounded-lg hover:bg-white/10"
            >
              Try AI editor
            </Link>
          </div>
        </div>
      </div>
    </MarketingShell>
  );
}
