"use client";

import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import { MessageThread } from "@/components/messaging/MessageThread";
import { useClientSession } from "./ClientPortalShell";

// Photographer ⇄ their matched studio. The studio sees this photographer only
// by their Editheraphy code; neither side's email or phone is ever exchanged.
export function ClientMessagesPanel() {
  const session = useClientSession();

  return (
    <section>
      <h2 className="text-lg font-bold text-ep-navy">Message your studio</h2>
      <p className="mt-1 text-sm text-ep-muted">
        Send shoot instructions, deadlines and revision notes straight to your
        editors. Your name and contact details stay private — the studio knows
        you only by your Editheraphy client code.
      </p>
      <div className="mt-4">
        {session.teamId ? (
          <MessageThread viewer="client" />
        ) : (
          <p className="rounded-2xl border border-ep-border bg-white p-6 text-sm text-ep-muted">
            You&apos;ll be able to message a studio once you approve a free
            sample.{" "}
            <SampleJourneyLink
              href="/samples/request#request"
              className="text-ep-blue hover:underline"
            >
              Request one →
            </SampleJourneyLink>
          </p>
        )}
      </div>
    </section>
  );
}
