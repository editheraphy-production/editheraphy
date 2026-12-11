"use client";

import { ClientPortalShell } from "@/components/client-portal/ClientPortalShell";
import { ClientSubmissionPanel } from "@/components/client-portal/ClientSubmissionPanel";
import { ClientMessagesPanel } from "@/components/client-portal/ClientMessagesPanel";

// The guard lives in the shell (invoked here, not in a layout) because
// /client-portal/login is a child route — a layout guard would also wrap the
// login page and redirect it to itself.
export default function ClientPortalPage() {
  return (
    <ClientPortalShell>
      <div className="space-y-6">
        <ClientSubmissionPanel />
        <ClientMessagesPanel />
      </div>
    </ClientPortalShell>
  );
}
