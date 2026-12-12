"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeAlt?: string;
  afterAlt?: string;
  label?: string;
  className?: string;
  priority?: boolean;
}

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeAlt = "Before editing",
  afterAlt = "After editing",
  label = "Compare before and after",
  className = "",
  priority = false,
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);

  return (
    <div className={`relative isolate select-none overflow-hidden rounded-xl bg-ep-navy focus-within:ring-2 focus-within:ring-inset focus-within:ring-white ${className}`}>
      {/* Studio portfolios also accept externally hosted images. */}
      {/* eslint-disable @next/next/no-img-element */}
      <img src={afterSrc} alt={afterAlt} loading={priority ? "eager" : "lazy"} draggable={false}
        className="block h-full w-full object-cover" />
      <img src={beforeSrc} alt={beforeAlt} loading={priority ? "eager" : "lazy"} draggable={false}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }} />
      {/* eslint-enable @next/next/no-img-element */}

      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white"
        style={{ left: `${position}%` }} />
      <div aria-hidden="true" className="pointer-events-none absolute top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-ep-blue text-white shadow-lg"
        style={{ left: `clamp(22px, ${position}%, calc(100% - 22px))` }}>
        <ArrowLeftRight className="h-4 w-4" />
      </div>
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-3 rounded-full bg-ep-navy/80 px-3 py-1 text-xs font-semibold text-white">Before</span>
      <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3 rounded-full bg-ep-navy/80 px-3 py-1 text-xs font-semibold text-white">After</span>

      <input
        type="range"
        min={0}
        max={100}
        value={position}
        aria-label={label}
        aria-valuetext={`${position}% before, ${100 - position}% after`}
        onChange={(event) => setPosition(event.currentTarget.valueAsNumber)}
        className="absolute inset-0 m-0 h-full w-full cursor-col-resize touch-pan-y opacity-0"
      />
    </div>
  );
}
