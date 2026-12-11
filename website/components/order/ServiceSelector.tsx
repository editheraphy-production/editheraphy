"use client";

import { type FC } from "react";
import { Star } from "lucide-react";
import { useOrderStore } from "@/store/orderStore";
import {
  SERVICE_LABELS,
  SERVICE_DESCRIPTIONS,
  SERVICE_PRICES_CENTS,
  SERVICE_UNITS,
  formatCents,
} from "@/lib/pricing";
import type { ServiceType } from "@/types";
import { cn } from "@/lib/utils";

const ALL_SERVICES: ServiceType[] = [
  "basic_edit",
  "hdr_blend",
  "sky_replacement",
  "twilight_conversion",
  "virtual_staging",
  "video_walkthrough",
  "drone_edit",
];

const POPULAR: ServiceType[] = ["basic_edit", "hdr_blend", "sky_replacement"];

export const ServiceSelector: FC = () => {
  const { items, setItem, removeItem } = useOrderStore();

  const getQty = (type: ServiceType) =>
    items.find((i) => i.serviceType === type)?.quantity ?? 0;

  const handleQtyChange = (type: ServiceType, raw: string) => {
    const qty = parseInt(raw, 10);
    if (!qty || qty < 1) {
      removeItem(type);
    } else {
      setItem(type, qty);
    }
  };

  return (
    <div className="space-y-3">
      {ALL_SERVICES.map((type) => {
        const qty = getQty(type);
        const selected = qty > 0;
        const isPopular = POPULAR.includes(type);

        return (
          <div
            key={type}
            className={cn(
              "rounded-xl border p-4 transition-all duration-200",
              selected
                ? "border-ep-teal bg-ep-teal/5 shadow-sm"
                : "border-ep-border bg-white hover:border-ep-blue/30 hover:shadow-sm",
            )}
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id={type}
                checked={selected}
                onChange={(e) =>
                  e.target.checked ? setItem(type, 1) : removeItem(type)
                }
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-ep-teal"
              />
              <label htmlFor={type} className="flex-1 cursor-pointer">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="flex items-center gap-2 text-sm font-semibold text-ep-navy">
                      {SERVICE_LABELS[type]}
                      {isPopular && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-ep-blue/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ep-blue">
                          <Star size={10} aria-hidden="true" />
                          Popular
                        </span>
                      )}
                    </span>
                    <p className="mt-0.5 text-xs leading-relaxed text-ep-muted">
                      {SERVICE_DESCRIPTIONS[type]}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-ep-blue">
                    {formatCents(SERVICE_PRICES_CENTS[type])}
                    <span className="block text-right text-[10px] font-normal text-ep-muted">
                      /{SERVICE_UNITS[type].replace("per ", "")}
                    </span>
                  </span>
                </div>
              </label>
            </div>

            {selected && (
              <div className="mt-3 ml-7 flex items-center gap-3">
                <label
                  htmlFor={`qty-${type}`}
                  className="text-xs font-medium text-ep-muted"
                >
                  Quantity:
                </label>
                <input
                  id={`qty-${type}`}
                  type="number"
                  min={1}
                  max={10000}
                  value={qty}
                  onChange={(e) => handleQtyChange(type, e.target.value)}
                  className="w-24 cursor-pointer rounded-lg border border-ep-border px-3 py-2 text-sm focus:border-ep-blue focus:outline-none focus:ring-2 focus:ring-ep-blue/20"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
