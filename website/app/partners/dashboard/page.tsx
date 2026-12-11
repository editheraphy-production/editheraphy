import { worksetsEnabled } from "@/lib/worksets/server";
import Link from "next/link";

import { ClientRoster } from "@/components/partners/dashboard/ClientRoster";
import { CreditBalance } from "@/components/partners/dashboard/CreditBalance";
import { InvoiceRequestPanel } from "@/components/partners/dashboard/InvoiceRequestPanel";
import { AIToolsPanel } from "@/components/partners/dashboard/AIToolsPanel";
import { ReviewCyclePanel } from "@/components/partners/dashboard/ReviewCyclePanel";
import { SampleQueuePanel } from "@/components/partners/dashboard/SampleQueuePanel";
import { TeamInbox } from "@/components/partners/dashboard/TeamInbox";
import { StudioOrdersPanel } from "@/components/partners/dashboard/StudioOrdersPanel";

export default function PartnerDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ep-navy">Studio dashboard</h1>
        <p className="mt-1 text-sm text-ep-muted">
          Edit free samples, message your clients, request invoices, and send AI
          editing jobs to Editheraphy.
        </p>
      </div>

      {worksetsEnabled() && (
        <Link href="/worksets" className="block rounded-2xl border border-ep-border bg-white p-5 font-semibold text-ep-blue">
          Open your photo workset queue
        </Link>
      )}

      {/* Paid work from matched clients — highest priority */}
      <StudioOrdersPanel />

      {/* New business: samples Editheraphy routed to this studio */}
      <SampleQueuePanel />

      {/* Day-to-day client comms — clients shown by code name only */}
      <TeamInbox />

      {/* Clients + credit */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ClientRoster />
        <CreditBalance />
      </div>

      {/* Final quality review loop */}
      <ReviewCyclePanel />

      <Link
        href="/partners/dashboard/ai-workflows"
        className="block rounded-2xl border border-ep-blue/20 bg-ep-blue/5 p-5 transition-colors hover:bg-ep-blue/10"
      >
        <p className="font-bold text-ep-navy">
          Open exterior-removal production queue →
        </p>
        <p className="mt-1 text-sm text-ep-muted">
          Review before/after results, record failure tags, approve, and
          deliver.
        </p>
      </Link>

      {/* Bottom row: invoices + AI tools */}
      <div className="grid gap-6 lg:grid-cols-2">
        <InvoiceRequestPanel />
        <AIToolsPanel />
      </div>

    </div>
  );
}
