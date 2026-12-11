import { redirect } from "next/navigation";
import { PartnerDashboardShell } from "@/components/partners/dashboard/PartnerDashboardShell";
import { resolveAccountContext } from "@/lib/account-context";
import { getSessionUser } from "@/lib/supabase-server";

export default async function PartnerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/signin?next=/partners/dashboard");

  const account = await resolveAccountContext(user);
  if (account.role !== "editor" || !account.partnerTeamId) redirect(account.redirectTo);

  return (
    <PartnerDashboardShell session={{
      userId: user.id,
      teamId: account.partnerTeamId,
      email: user.email ?? "",
    }}>
      {children}
    </PartnerDashboardShell>
  );
}
