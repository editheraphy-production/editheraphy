import { Camera, Palette, UserRound, type LucideIcon } from "lucide-react";
import {
  PARTNER_CLIENT_ROLE,
  PARTNER_EDITOR_ROLE,
  type PartnerAuthRole,
} from "@/lib/partners-portal";

export type PortalKey = "customer" | "photographer" | "editor";

export type SignInPortal = {
  key: PortalKey;
  /** Short label used in the navbar account menu. */
  label: string;
  /** Longer heading used on the /account picker cards. */
  title: string;
  description: string;
  loginHref: string;
  /** Where an already-signed-in user of this portal belongs. */
  dashboardHref: string;
  icon: LucideIcon;
  /** Supabase `app_metadata.role` for this portal — null for retail customers. */
  role: PartnerAuthRole | null;
};

// Every sign-in door Editheraphy has, in one place, so the navbar menu and the
// /account page can never drift apart.
export const SIGN_IN_PORTALS: SignInPortal[] = [
  {
    key: "photographer",
    label: "Photographer sign in",
    title: "Photographers",
    description:
      "Drop in a link to your shoot and track every edit your team is working on.",
    loginHref: "/client-portal/login",
    dashboardHref: "/client-portal",
    icon: Camera,
    role: PARTNER_CLIENT_ROLE,
  },
  {
    key: "editor",
    label: "Editing team sign in",
    title: "Editing teams",
    description:
      "Partner studios: pick up assigned jobs, deliver files and raise invoices.",
    loginHref: "/partners/login",
    dashboardHref: "/partners/dashboard",
    icon: Palette,
    role: PARTNER_EDITOR_ROLE,
  },
  {
    key: "customer",
    label: "Customer sign in",
    title: "Customers",
    description:
      "Magic-link sign in to see your order history, or look up a single order by ID.",
    loginHref: "/account/login",
    dashboardHref: "/account",
    icon: UserRound,
    role: null,
  },
];

export function portalForRole(role: string | null | undefined): SignInPortal {
  return (
    SIGN_IN_PORTALS.find((portal) => portal.role === role) ??
    SIGN_IN_PORTALS[SIGN_IN_PORTALS.length - 1]
  );
}
