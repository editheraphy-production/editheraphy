import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createServiceClient } from "@/lib/supabase-server";
import { MarketingShell } from "@/components/MarketingShell";
import { ListingInquiryForm } from "@/components/listings/ListingInquiryForm";
import type { PropertyListing } from "@/types";

interface ListingPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ListingPageProps): Promise<Metadata> {
  const { slug } = await params;
  return { title: slug.replace(/-/g, " ") };
}

export default async function ListingDetailPage({ params }: ListingPageProps) {
  const { slug } = await params;
  let listing: PropertyListing | null = null;

  try {
    const db = createServiceClient();
    const { data } = await db
      .from("edi_property_listings")
      .select("*, edi_property_listing_media(*)")
      .eq("slug", slug)
      .eq("status", "published")
      .single();
    listing = data as PropertyListing;
  } catch {
    // not found
  }

  if (!listing) notFound();

  const media = (listing.property_listing_media ?? []).sort(
    (a, b) => a.sort_order - b.sort_order,
  );

  return (
    <MarketingShell>
      <article className="max-w-5xl mx-auto px-6 py-12">
        <Link href="/listings" className="text-teal text-sm hover:underline">
          ← All listings
        </Link>

        <div className="mt-6 grid lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-gray-100 mb-4">
              {listing.hero_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={listing.hero_image_url}
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
              ) : null}
            </div>

            {media.length > 1 && (
              <div className="grid grid-cols-3 gap-2">
                {media.slice(1, 7).map((item) => (
                  <div
                    key={item.id}
                    className="aspect-square rounded-lg overflow-hidden bg-gray-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.caption ?? listing.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            <h1 className="text-3xl font-bold text-navy mt-8">
              {listing.title}
            </h1>
            <p className="text-gray-500 mt-2">
              {[listing.address_line, listing.city, listing.state]
                .filter(Boolean)
                .join(", ")}
            </p>

            <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-600">
              {listing.beds != null && <span>{listing.beds} bedrooms</span>}
              {listing.baths != null && <span>{listing.baths} baths</span>}
              {listing.sqft != null && (
                <span>{listing.sqft.toLocaleString()} sq ft</span>
              )}
            </div>

            {listing.description && (
              <p className="mt-6 text-gray-600 leading-relaxed">
                {listing.description}
              </p>
            )}

            <p className="mt-6 text-xs text-gray-400">
              Photos edited by Editheraphy
            </p>
          </div>

          <aside className="lg:sticky lg:top-28 h-fit">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              {listing.price_display && (
                <p className="text-3xl font-bold text-navy mb-4">
                  {listing.price_display}
                </p>
              )}
              <h2 className="font-semibold text-gray-900 mb-4">
                Schedule a showing
              </h2>
              <ListingInquiryForm
                listingTitle={listing.title}
                listingSlug={listing.slug}
              />
              {listing.contact_phone && (
                <a
                  href={`tel:${listing.contact_phone}`}
                  className="mt-4 block text-center text-sm text-teal font-medium hover:underline"
                >
                  Or call {listing.contact_phone}
                </a>
              )}
            </div>
          </aside>
        </div>
      </article>
    </MarketingShell>
  );
}
