"use client";

import { useOrderStore } from "@/store/orderStore";
import { SHOOT_PRESETS } from "@/lib/shootPresets";
import { calculateOrderTotal, formatCents } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export function ShootPresets() {
  const { items, applyPreset } = useOrderStore();

  return (
    <div className="mb-6">
      <p className="mb-3 text-sm font-semibold text-ep-navy">
        Start with a shoot preset
      </p>
      <p className="mb-3 text-xs text-ep-muted">A preset replaces your current selections. You can adjust quantities after applying it.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {SHOOT_PRESETS.map((preset) => {
          const isActive = items.length === preset.items.length && preset.items.every(
            (presetItem) => items.some((item) => item.serviceType === presetItem.serviceType && item.quantity === presetItem.quantity),
          );
          const { totalCents } = calculateOrderTotal(preset.items, false);

          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => applyPreset(preset.items)}
              className={cn(
                "cursor-pointer rounded-xl border p-4 text-left transition-all duration-200",
                isActive
                  ? "border-ep-teal bg-ep-teal/5 shadow-sm ring-1 ring-ep-teal/30"
                  : "border-ep-border bg-white hover:border-ep-blue/40 hover:shadow-sm",
              )}
            >
              <p className="font-semibold text-ep-navy text-sm">
                {preset.name}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ep-muted">
                {preset.description}
              </p>
              <p className="mt-2 text-sm font-bold text-ep-blue">
                {formatCents(totalCents)}
              </p>
            </button>
          );
        })}
      </div>

    </div>
  );
}
