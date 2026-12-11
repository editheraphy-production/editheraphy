import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminActor } from "@/lib/admin-session";
import { worksetsEnabled } from "@/lib/worksets/server";
import { createServiceClient } from "@/lib/supabase-server";
import { ProvisionPartnerForm } from "@/components/admin/ProvisionPartnerForm";
import { ProvisionClientLoginForm } from "@/components/admin/ProvisionClientLoginForm";
import type {
  PartnerTeamRow,
  PartnerAccountRow,
  PartnerClientRow,
} from "@/lib/partners-portal";

export const metadata: Metadata = { title: "Admin — Partner logins" };
export const revalidate = 0;

export default async function AdminPartnersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  if ((await getAdminActor())?.role !== "admin") notFound();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = params.status === "active" || params.status === "paused" ? params.status : "";
  let teams: Pick<PartnerTeamRow, "id" | "slug" | "display_name" | "status">[] =
    [];
  let accounts: Pick<
    PartnerAccountRow,
    "id" | "partner_team_id" | "email" | "display_name" | "role"
  >[] = [];
  let clients: Pick<
    PartnerClientRow,
    | "id"
    | "partner_team_id"
    | "business_name"
    | "contact_email"
    | "auth_user_id"
  >[] = [];
  const invoiceByStatus: Record<string, number> = {};
  const aiByStatus: Record<string, number> = {};

  try {
    const db = createServiceClient();
    const [teamRes, accRes, clientRes] = await Promise.all([
      db
        .from("edi_partner_teams")
        .select("id, slug, display_name, status")
        .order("display_name", { ascending: true }),
      db
        .from("edi_partner_accounts")
        .select("id, partner_team_id, email, display_name, role")
        .order("created_at", { ascending: true }),
      db
        .from("edi_partner_clients")
        .select(
          "id, partner_team_id, business_name, contact_email, auth_user_id",
        )
        .order("business_name", { ascending: true }),
    ]);
    teams = teamRes.data ?? [];
    accounts = accRes.data ?? [];
    clients = clientRes.data ?? [];

    // Read-only cross-team rollup: counts by status, no per-row detail.
    const [invRes, aiRes] = await Promise.all([
      db.from("edi_invoice_requests").select("status"),
      db.from("edi_partner_ai_requests").select("status"),
    ]);
    for (const r of invRes.data ?? []) {
      invoiceByStatus[r.status] = (invoiceByStatus[r.status] ?? 0) + 1;
    }
    for (const r of aiRes.data ?? []) {
      aiByStatus[r.status] = (aiByStatus[r.status] ?? 0) + 1;
    }
  } catch {
    // DB / migration not yet applied — render empty state.
  }

  const search = q.toLowerCase();
  const visibleTeams = teams.filter((team) => (!status || status === team.status) &&
    (team.display_name.toLowerCase().includes(search) || team.slug.toLowerCase().includes(search)));
  const accountsByTeam = new Map<string, typeof accounts>();
  for (const a of accounts) {
    const list = accountsByTeam.get(a.partner_team_id) ?? [];
    list.push(a);
    accountsByTeam.set(a.partner_team_id, list);
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-gray-900">Studios</h1>
      <p className="mb-8 max-w-2xl text-sm text-gray-500">
        Provision editor logins for partner studios. Each login is a Supabase
        Auth user tagged as a partner editor and scoped to one team. Give the
        issued password to the editor over a secure channel — it is never stored
        in the app.
      </p>

      {/* Provision form */}
      <div className="mb-10 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-4 font-bold text-gray-900">
          Provision an editor login
        </h2>
        <ProvisionPartnerForm teams={teams} />
      </div>

      {/* Photographer client logins */}
      <div className="mb-10 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-1 font-bold text-gray-900">
          Provision a photographer client login
        </h2>
        <p className="mb-4 max-w-2xl text-sm text-gray-500">
          Gives a photographer access to the client portal, where they submit
          Drive links to their editing team. The client must already exist on
          the team (the editing team adds them from their dashboard).
        </p>
        <ProvisionClientLoginForm teams={teams} clients={clients} />
      </div>

      {/* Cross-team rollup (read-only) */}
      <div className="mb-10 grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="mb-3 font-bold text-gray-900">
            Invoice requests by status
          </h2>
          {Object.keys(invoiceByStatus).length === 0 ? (
            <p className="text-sm text-gray-400">No invoice requests yet.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {Object.entries(invoiceByStatus).map(([status, count]) => (
                <li key={status} className="flex justify-between">
                  <span className="text-gray-600">
                    {status.replace(/_/g, " ")}
                  </span>
                  <span className="font-semibold text-gray-900">{count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="mb-3 font-bold text-gray-900">
            AI requests by status
          </h2>
          {Object.keys(aiByStatus).length === 0 ? (
            <p className="text-sm text-gray-400">No AI requests yet.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {Object.entries(aiByStatus).map(([status, count]) => (
                <li key={status} className="flex justify-between">
                  <span className="text-gray-600">
                    {status.replace(/_/g, " ")}
                  </span>
                  <span className="font-semibold text-gray-900">{count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Teams + accounts */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-4 font-bold text-gray-900">
          Teams &amp; provisioned editors
        </h2>
        <form className="mb-4 flex flex-wrap items-end gap-3 text-sm">
          <label>Studio name<input name="q" defaultValue={q} maxLength={100} className="block rounded border p-2" /></label>
          <label>Status<select name="status" defaultValue={status} className="block rounded border p-2">
            <option value="">All statuses</option><option value="active">Active</option><option value="paused">Paused</option>
          </select></label>
          <button className="rounded border px-3 py-2 font-semibold">Filter</button>
        </form>
        {visibleTeams.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-600">No studios match these filters.</p>
        ) : (
          <div className="space-y-4">
            {visibleTeams.map((t) => {
              const teamAccounts = accountsByTeam.get(t.id) ?? [];
              return (
                <div
                  key={t.id}
                  className="rounded-lg border border-gray-100 bg-gray-50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link
                        href={`/admin/partners/${t.id}`}
                        className="font-semibold text-gray-900 hover:text-teal hover:underline"
                      >
                        {t.display_name}
                      </Link>
                      <p className="text-xs text-gray-400">/{t.slug}</p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        t.status === "active"
                          ? "bg-teal/10 text-teal"
                          : "bg-amber/10 text-amber"
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  {worksetsEnabled() && <Link href={`/admin/worksets?team=${t.id}`} className="text-sm font-semibold text-blue-700">View assigned worksets</Link>}
                  {teamAccounts.length > 0 ? (
                    <ul className="mt-3 space-y-1">
                      {teamAccounts.map((a) => (
                        <li
                          key={a.id}
                          className="flex items-center gap-2 text-sm text-gray-600"
                        >
                          <span className="font-medium text-gray-800">
                            {a.email}
                          </span>
                          {a.display_name && (
                            <span className="text-gray-400">
                              · {a.display_name}
                            </span>
                          )}
                          <span className="ml-auto rounded bg-gray-200 px-1.5 py-0.5 text-xs text-gray-600">
                            {a.role}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-xs text-gray-400">
                      No editor login provisioned yet.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
