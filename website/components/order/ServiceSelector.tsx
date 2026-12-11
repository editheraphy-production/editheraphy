"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Clapperboard, Minus, Plane, Plus, X } from "lucide-react";
import { useOrderStore } from "@/store/orderStore";
import { SERVICE_LABELS, SERVICE_DESCRIPTIONS, SERVICE_PRICES_CENTS, SERVICE_UNITS, formatCents } from "@/lib/pricing";
import { MAX_QUANTITY_PER_ITEM, SERVICE_TYPES } from "@/lib/validations/order";
import { cn } from "@/lib/utils";
import type { ServiceType } from "@/types";

const serviceImages: Partial<Record<ServiceType, string>> = {
  basic_edit: "single-exposure",
  hdr_blend: "multiple-exposure",
  sky_replacement: "sky-replacement",
  twilight_conversion: "twilight",
  virtual_staging: "virtual-staging",
};

function QuantityControl({ type, quantity }: { type: ServiceType; quantity: number }) {
  const setItem = useOrderStore((state) => state.setItem);
  const [draft, setDraft] = useState<string | null>(null);
  const name = SERVICE_LABELS[type];
  const control = "inline-flex h-10 w-10 items-center justify-center rounded-lg border border-ep-border bg-white text-ep-navy hover:bg-ep-blue-50 disabled:opacity-35";

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={`${name} quantity controls`}>
      <button type="button" className={control} aria-label={`Decrease ${name} quantity`}
        disabled={quantity <= 1} onClick={() => setItem(type, quantity - 1)}>
        <Minus size={15} aria-hidden="true" />
      </button>
      <input
        aria-label={`${name} quantity`}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={3}
        value={draft ?? quantity}
        onBlur={() => setDraft(null)}
        onChange={(event) => {
          const raw = event.target.value;
          if (!/^\d{0,3}$/.test(raw)) return;
          const next = Number(raw);
          if (next >= 1 && next <= MAX_QUANTITY_PER_ITEM) {
            setDraft(null);
            setItem(type, next);
          } else {
            setDraft(raw === "" || next === 0 ? raw : String(MAX_QUANTITY_PER_ITEM));
            if (next > MAX_QUANTITY_PER_ITEM) setItem(type, MAX_QUANTITY_PER_ITEM);
          }
        }}
        className="h-10 w-12 rounded-lg border border-ep-border bg-white text-center text-sm font-semibold text-ep-navy"
      />
      <button type="button" className={control} aria-label={`Increase ${name} quantity`}
        disabled={quantity >= MAX_QUANTITY_PER_ITEM} onClick={() => setItem(type, quantity + 1)}>
        <Plus size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

export function ServiceSelector() {
  const { items, setItem, removeItem } = useOrderStore();

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {SERVICE_TYPES.map((type) => {
        const quantity = items.find((item) => item.serviceType === type)?.quantity ?? 0;
        const photo = serviceImages[type];
        const Icon = type === "video_walkthrough" ? Clapperboard : Plane;
        const name = SERVICE_LABELS[type];

        return (
          <article key={type} className={cn(
            "flex min-w-0 flex-col rounded-2xl border bg-white p-4 transition-colors",
            quantity ? "border-ep-blue/45 bg-ep-blue-50/30 ring-1 ring-ep-blue/20" : "border-ep-border hover:border-ep-blue/35",
          )}>
            <div className="flex items-center gap-3">
              <div className="relative flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-ep-blue-50 text-ep-blue">
                {photo ? <Image src={`/images/before-after/${photo}-after.jpg`} fill sizes="56px" alt="" className="object-cover" /> : <Icon size={22} aria-hidden="true" />}
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold leading-snug text-ep-navy">{name}</h3>
                <p className="mt-1 text-xs text-ep-muted">
                  <strong className="text-sm text-ep-blue">{formatCents(SERVICE_PRICES_CENTS[type])}</strong>{" "}
                  {type === "hdr_blend" ? "per finished image" : SERVICE_UNITS[type]}
                </p>
              </div>
            </div>
            <p className="mb-4 mt-3 text-sm leading-relaxed text-ep-muted">{SERVICE_DESCRIPTIONS[type]}</p>
            <div className="mt-auto flex min-h-10 items-center justify-between gap-2">
              {quantity ? (
                <>
                  <QuantityControl type={type} quantity={quantity} />
                  <button type="button" aria-label={`Remove ${name}`} onClick={() => removeItem(type)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ep-muted hover:bg-white hover:text-ep-navy">
                    <X size={17} aria-hidden="true" />
                  </button>
                </>
              ) : (
                <button type="button" aria-label={`Add ${name}`} onClick={() => setItem(type, 1)}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-ep-border bg-white text-sm font-semibold text-ep-blue hover:border-ep-blue/40 hover:bg-ep-blue-50">
                  <Plus size={16} aria-hidden="true" /> Add service
                </button>
              )}
              {quantity > 0 && <Check size={16} className="hidden shrink-0 text-ep-teal xl:block" aria-hidden="true" />}
            </div>
          </article>
        );
      })}
    </div>
  );
}
