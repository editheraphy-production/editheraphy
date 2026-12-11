import { PartnerDashboardShell } from "@/components/partners/dashboard/PartnerDashboardShell";

// Guards the entire /partners/dashboard subtree (client-side session + role
// check inside the shell). /partners/login stays public because it lives
// outside this layout.
export default function PartnerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PartnerDashboardShell>{children}</PartnerDashboardShell>;
}
