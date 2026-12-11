import type { FC } from "react";

type Tone = "blue" | "teal" | "amber" | "gray" | "green";

const TONES: Record<Tone, string> = {
  blue: "bg-ep-blue/10 text-ep-blue",
  teal: "bg-ep-teal/10 text-ep-teal",
  amber: "bg-ep-amber/10 text-ep-amber",
  gray: "bg-gray-100 text-gray-600",
  green: "bg-emerald-100 text-emerald-700",
};

export const StatusPill: FC<{ label: string; tone?: Tone }> = ({
  label,
  tone = "gray",
}) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}
  >
    {label}
  </span>
);
