import Image from "next/image";

interface LogoMarkProps {
  /** Rendered edge length in px. The mark is authored square. */
  size?: number;
  className?: string;
  /** Set on the above-the-fold navbar instance so it isn't lazy-loaded. */
  priority?: boolean;
}

/**
 * The Editheraphy aperture mark.
 *
 * Renders the synced asset rather than inlining the geometry. `public/icon.svg`
 * is generated output from `logo/editheraphy/` — regenerate there and run
 * `node scripts/sync-brand-assets.mjs`, never redraw it in a component.
 *
 * Decorative by default: every place this is used sits next to the
 * "Editheraphy" wordmark, so announcing it again would just repeat the brand
 * name to screen readers.
 */
export function LogoMark({
  size = 28,
  className = "",
  priority = false,
}: LogoMarkProps) {
  return (
    <Image
      src="/icon.svg"
      alt=""
      width={size}
      height={size}
      priority={priority}
      aria-hidden="true"
      className={className}
    />
  );
}
