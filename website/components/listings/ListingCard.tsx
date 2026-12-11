import Link from "next/link";
import type { PropertyListing } from "@/types";

interface ListingCardProps {
  listing: PropertyListing;
}

export function ListingCard({ listing }: ListingCardProps) {
  const hero =
    listing.hero_image_url ?? listing.property_listing_media?.[0]?.url ?? null;

  return (
    <Link
      href={`/listings/${listing.slug}`}
      className="group block rounded-xl border border-gray-200 overflow-hidden bg-white hover:shadow-lg transition-shadow"
    >
      <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden">
        {hero ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={hero}
            alt={listing.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-sky/20 to-teal/20" />
        )}
        {listing.price_display && (
          <span className="absolute bottom-3 left-3 bg-navy/90 text-white text-sm font-bold px-3 py-1 rounded-full">
            {listing.price_display}
          </span>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-bold text-navy group-hover:text-teal transition-colors">
          {listing.title}
        </h3>
        <p className="text-gray-500 text-sm mt-1">
          {[listing.city, listing.state].filter(Boolean).join(", ")}
        </p>
        {(listing.beds != null || listing.sqft != null) && (
          <p className="text-gray-400 text-xs mt-2">
            {listing.beds != null && `${listing.beds} bed`}
            {listing.beds != null && listing.sqft != null && " · "}
            {listing.sqft != null && `${listing.sqft.toLocaleString()} sqft`}
          </p>
        )}
      </div>
    </Link>
  );
}
