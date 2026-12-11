import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase-server";
import { LedgerEntryForm } from "@/components/admin/LedgerEntryForm";
import { formatCents } from "@/lib/pricing";
import type {
  PartnerTeamRow,
  PartnerClientRow,
  CreditLedgerRow,
} from "@/lib/partners-portal";

export const metadata: Metadata = { title: "Admin — Partner team" };
export const revalidate = 0;

const REASON_LABEL: Record<CreditLedgerRow["reason"], string> = {
  referral_grant: "Referral grant",
  client_free_tier: "Client free tier",
  ai_usage_debit: "AI usage",
  admin_adjustment: "Manual adjustment",
};

export default async function AdminPartnerTeamPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;

  let team: Pick<
    PartnerTeamRow,
    "id" | "slug" | "display_name" | "status"
  > | null = null;
  let clients: Pick<
    PartnerClientRow,
    "id" | "business_name" | "contact_email" | "auth_user_id"
  >[] = [];
  let ledger: CreditLedgerRow[] = [];

  try {
    const db = createServiceClient();
    const [teamRes, clientRes, ledgerRes] = await Promise.all([
      db
        .from("edi_partner_teams")
        .select("id, slug, display_name, status")
        .eq("id", teamId)
        .maybeSingle(),
      db
        .from("edi_partner_clients")
        .select("id, business_name, contact_email, auth_user_id")
        .eq("partner_team_id", teamId)
        .order("business_name", { ascending: true }),
      db
        .from("edi_partner_credit_ledger")
        .select("*")
        .eq("partner_team_id", teamId)
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    team = teamRes.data ?? null;
    clients = clientRes.data ?? [];
    ledger = (ledgerRes.data as CreditLedgerRow[]) ?? [];
  } catch {
    // DB unreachable / migration not applied — fall through to notFound below.
  }

  if (!team) notFound();

  const balance = ledger[0]?.balance_after_cents ?? 0;

  return (
    <div>
      <Link
        href="/admin/partners"
        className="text-sm text-gray-500 hover:text-gray-800"
      >
        ← All partner teams
      </Link>

      <div className="mt-3 mb-8 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900">
          {team.display_name}
        </h1>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            team.status === "active"
              ? "bg-teal/10 text-teal"
              : "bg-amber/10 text-amber"
          }`}
        >
          {team.status}
        </span>
        <span className="text-sm text-gray-400">/{team.slug}</span>
      </div>

      {/* Balance + clients */}
      <div className="mb-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Credit balance
          </p>
          <p className="mt-2 text-3xl font-extrabold text-gray-900">
            {formatCents(balance)}
          </p>
          <p className="mt-2 text-xs text-gray-400">
            From the most recent ledger entry.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="mb-4 font-bold text-gray-900">
            Clients ({clients.length})
          </h2>
          {clients.length === 0 ? (
            <p className="text-sm text-gray-400">
              No clients yet — the editing team adds them from their dashboard.
            </p>
          ) : (
            <ul className="space-y-2">
              {clients.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-900">
                      {c.business_name}
                    </p>
                    <p className="truncate text-xs text-gray-400">
                      {c.contact_email ?? "—"}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-xs ${
                      c.auth_user_id
                        ? "bg-teal/10 text-teal"
                        : "bg-gray-200 text-gray-500"
                    }`}
                  >
                    {c.auth_user_id ? "portal login" : "no login"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Add ledger entry */}
      <div className="mb-8 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-1 font-bold text-gray-900">Add a credit entry</h2>
        <p className="mb-4 max-w-2xl text-sm text-gray-500">
          Grants and manual adjustments only. AI-usage debits and client
          free-tier entries are written by the system once AI billing is live.
        </p>
        <LedgerEntryForm teamId={team.id} clients={clients} />
      </div>

      {/* Ledger history */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-4 font-bold text-gray-900">Credit ledger</h2>
        {ledger.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-400">
            No ledger entries yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs text-gray-500">
                  <th className="pb-2 pr-4 font-semibold">Date</th>
                  <th className="pb-2 pr-4 font-semibold">Reason</th>
                  <th className="pb-2 pr-4 font-semibold">Change</th>
                  <th className="pb-2 pr-4 font-semibold">Balance</th>
                  <th className="pb-2 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((row) => (
                  <tr key={row.id} className="border-b border-gray-100">
                    <td className="py-2.5 pr-4 text-gray-500">
                      {new Date(row.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 pr-4 text-gray-800">
                      {REASON_LABEL[row.reason]}
                    </td>
                    <td
                      className={`py-2.5 pr-4 font-medium ${
                        row.delta_cents < 0 ? "text-red-600" : "text-teal"
                      }`}
                    >
                      {row.delta_cents < 0 ? "−" : "+"}
                      {formatCents(Math.abs(row.delta_cents))}
                    </td>
                    <td className="py-2.5 pr-4 text-gray-800">
                      {formatCents(row.balance_after_cents)}
                    </td>
                    <td className="py-2.5 text-gray-500">{row.notes ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
