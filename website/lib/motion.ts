"use client";

import { useReducedMotion } from "framer-motion";

export const fadeUpVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

export const fadeUpTransition = {
  duration: 0.35,
  ease: "easeOut" as const,
};

export function useSafeReducedMotion(): boolean {
  return useReducedMotion() ?? false;
}
