"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageThread } from "@/components/messaging/MessageThread";

interface ThreadSummary {
  clientId: string;
  clientCode: string;
  stylePreset: string | null;
  lastMessageAt: string | null;
  unread: number;
}

// Studio inbox — every client appears ONLY as their Editheraphy code name.
export function TeamInbox() {
  const [selected, setSelected] = useState<string | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ["message-threads"],
    queryFn: async (): Promise<ThreadSummary[]> => {
      const res = await fetch("/api/messages/threads", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not load inbox");
      return (json.threads ?? []) as ThreadSummary[];
    },
    refetchInterval: 30_000,
  });

  const active = selected ?? data?.[0]?.clientId ?? null;

  return (
    <section className="rounded-2xl border border-ep-border bg-white p-6">
      <h2 className="text-lg font-bold text-ep-navy">Client messages</h2>
      <p className="mt-1 text-sm text-ep-muted">
        Talk to your photographers directly. Clients appear by their Editheraphy
        code — contact details are never shared either way.
      </p>

      {isLoading ? (
        <p className="py-6 text-sm text-ep-muted">Loading inbox…</p>
      ) : error ? (
        <p className="py-6 text-sm text-red-600">{(error as Error).message}</p>
      ) : !data || data.length === 0 ? (
        <p className="py-6 text-sm text-ep-muted">
          No matched clients yet. Approved samples appear here automatically.
        </p>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
          <ul className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
            {data.map((t) => (
              <li key={t.clientId}>
                <button
                  type="button"
                  onClick={() => setSelected(t.clientId)}
                  className={`flex w-full items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm ${
                    active === t.clientId
                      ? "bg-ep-blue/10 font-semibold text-ep-navy"
                      : "text-ep-muted hover:bg-ep-surface"
                  }`}
                >
                  <span className="font-mono">{t.clientCode}</span>
                  {t.unread > 0 && (
                    <span className="rounded-full bg-ep-blue px-2 py-0.5 text-xs font-bold text-white">
                      {t.unread}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {active && (
            <MessageThread key={active} clientId={active} viewer="team" />
          )}
        </div>
      )}
    </section>
  );
}
