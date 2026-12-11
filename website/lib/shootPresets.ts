import type { ServiceType } from "@/types";

export interface ShootPreset {
  id: string;
  name: string;
  description: string;
  items: { serviceType: ServiceType; quantity: number }[];
}

/** One-click bundles photographers commonly order. */
export const SHOOT_PRESETS: ShootPreset[] = [
  {
    id: "standard",
    name: "Standard shoot",
    description:
      "25 MLS edits + 5 sky replacements — typical residential listing",
    items: [
      { serviceType: "basic_edit", quantity: 25 },
      { serviceType: "sky_replacement", quantity: 5 },
    ],
  },
  {
    id: "hdr",
    name: "HDR package",
    description: "20 bracket blends — interiors and mixed lighting",
    items: [{ serviceType: "hdr_blend", quantity: 20 }],
  },
  {
    id: "full-listing",
    name: "Full listing",
    description: "30 edits, 3 twilights, 2 staged rooms — premium package",
    items: [
      { serviceType: "basic_edit", quantity: 30 },
      { serviceType: "twilight_conversion", quantity: 3 },
      { serviceType: "virtual_staging", quantity: 2 },
    ],
  },
];
