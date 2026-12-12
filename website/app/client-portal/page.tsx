import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";
import { worksetsEnabled } from "@/lib/worksets/server";
import { ClientPortalShell } from "@/components/client-portal/ClientPortalShell";
import { ClientSubmissionPanel } from "@/components/client-portal/ClientSubmissionPanel";
import { ClientMessagesPanel } from "@/components/client-portal/ClientMessagesPanel";

export default async function ClientPortalPage() {
  const user = await getSessionUser();
  if (!user) redirect("/signin?next=/client-portal");

  const account = await resolveAccountContext(user);
  if (account.role !== "photographer" || !account.partnerClientId) {
    redirect(account.redirectTo);
  }

  return (
    <ClientPortalShell session={{
      userId: user.id,
      teamId: account.partnerTeamId,
      clientId: account.partnerClientId,
      email: user.email ?? "",
    }}>
      <div className="space-y-6">
        {worksetsEnabled() && (
          <Link href="/worksets" className="block rounded-2xl border border-ep-border bg-white p-5 font-semibold text-ep-blue">
            Open photo worksets and invoices
          </Link>
        )}
        {account.partnerTeamId ? (
          <>
            <ClientSubmissionPanel teamId={account.partnerTeamId} />
            <ClientMessagesPanel />
          </>
        ) : (
          <section className="rounded-2xl border border-ep-border bg-white p-6">
            <h1 className="text-2xl font-bold text-ep-navy">Your photographer portal is ready</h1>
            <p className="mt-2 text-sm text-ep-muted">
              Request a free sample to get matched with an editing studio. Once you approve the sample, you can send shoots and message your studio here.
            </p>
            <SampleJourneyLink href="/samples/request#request" className="mt-4 inline-block text-sm font-semibold text-ep-blue hover:underline">
              Request a free sample
            </SampleJourneyLink>
          </section>
        )}
      </div>
    </ClientPortalShell>
  );
}
