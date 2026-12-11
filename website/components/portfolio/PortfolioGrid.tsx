import { type FC } from "react";
import { BeforeAfterSlider } from "@/components/ui/BeforeAfterSlider";
import { SERVICE_LABELS } from "@/lib/pricing";
import type { PortfolioItem } from "@/types";

interface Props {
  items: PortfolioItem[];
}

export const PortfolioGrid: FC<Props> = ({ items }) => {
  if (items.length === 0) {
    return (
      <p className="text-gray-400 text-center py-16">
        Portfolio examples coming soon.
      </p>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => (
        <div key={item.id} className="space-y-2">
          <BeforeAfterSlider
            beforeSrc={item.before_image_url}
            afterSrc={item.after_image_url}
            className="aspect-[4/3]"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-teal bg-teal/10 px-2 py-0.5 rounded-full">
              {SERVICE_LABELS[item.category]}
            </span>
            {item.caption && (
              <span className="text-xs text-gray-400">{item.caption}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
