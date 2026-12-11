import Link from "next/link";
import { SIGN_IN_PORTALS, type PortalKey } from "@/components/account/portals";

/**
 * Footer shown under a login form so someone who landed on the wrong portal is
 * one click from the right one, instead of bouncing off an error message.
 */
export function OtherPortalLinks({ current }: { current: PortalKey }) {
  const others = SIGN_IN_PORTALS.filter((portal) => portal.key !== current);

  return (
    <div className="mt-6 border-t border-ep-border pt-4">
      <p className="text-xs font-semibold text-ep-navy">Not your login?</p>
      <div className="mt-2 flex flex-col gap-1.5">
        {others.map((portal) => (
          <Link
            key={portal.key}
            href={portal.loginHref}
            className="text-xs font-semibold text-ep-blue hover:underline"
          >
            {portal.label} →
          </Link>
        ))}
      </div>
    </div>
  );
}
