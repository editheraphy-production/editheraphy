import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminActor } from "@/lib/admin-session";
import { QuickAssignSample } from "@/components/admin/QuickAssignSample";
import { createServiceClient } from "@/lib/supabase-server";
import {
  SAMPLE_STATUS_LABELS,
  type SampleRequestRow,
  type SampleStatus,
} from "@/lib/samples";

export const metadata: Metadata = { title: "Sample requests" };
export const dynamic = "force-dynamic";

// Worklist order: what needs Editheraphy's action first.
const PRIORITY: Record<SampleStatus, number> = {
  requested: 0,
  team_delivered: 1,
  changes_requested: 2,
  assigned: 3,
  sent_to_client: 4,
  approved: 5,
  declined: 6,
  cancelled: 7,
};

const STATUS_TONE: Record<SampleStatus, string> = {
  requested: "bg-amber-100 text-amber-800",
  team_delivered: "bg-amber-100 text-amber-800",
  changes_requested: "bg-orange-100 text-orange-800",
  assigned: "bg-blue-100 text-blue-800",
  sent_to_client: "bg-indigo-100 text-indigo-800",
  approved: "bg-green-100 text-green-800",
  declined: "bg-gray-100 text-gray-600",
  cancelled: "bg-gray-100 text-gray-600",
};

export default async function AdminSamplesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  if ((await getAdminActor())?.role !== "admin") notFound();
  const assigned = (await searchParams).tab === "assigned";
  let rows: SampleRequestRow[] = [];
  let teams = new Map<string, string>();
  let loadError: string | null = null;

  try {
    const db = createServiceClient();
    let query = db.from("edi_sample_requests").select("*");
    if (assigned) query = query.in("status", ["requested", "assigned"]);
    const [samplesRes, teamsRes] = await Promise.all([
      query.order("created_at", { ascending: false }).limit(200),
      db.from("edi_partner_teams").select("id, display_name"),
    ]);
    if (samplesRes.error) throw new Error(samplesRes.error.message);
    rows = (samplesRes.data ?? []) as SampleRequestRow[];
    teams = new Map(
      (teamsRes.data ?? []).map((t) => [
        t.id as string,
        t.display_name as string,
      ]),
    );
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Could not load samples.";
  }

  rows.sort(
    (a, b) =>
      PRIORITY[a.status] - PRIORITY[b.status] ||
      b.created_at.localeCompare(a.created_at),
  );
  const needsAction = rows.filter((r) =>
    ["requested", "team_delivered"].includes(r.status),
  ).length;

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy">Sample requests</h1>
      <p className="mt-1 text-sm text-gray-500">
        {needsAction > 0
          ? `${needsAction} need your action (assign or QC).`
          : "Nothing waiting on you."}
      </p>

      <nav aria-label="Sample requests" className="mt-5 flex gap-4 text-sm font-semibold text-blue-700">
        <Link href="/admin/samples" aria-current={!assigned ? "page" : undefined}>All samples</Link>
        <Link href="/admin/samples?tab=assigned" aria-current={assigned ? "page" : undefined}>Assigned</Link>
      </nav>
      {assigned && <p className="mt-2 text-sm text-gray-600">Quick assign sends a waiting sample to an Available studio. It prefers the requested studio when possible.</p>}

      {loadError ? (
        <p className="mt-8 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {loadError}
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-8 text-sm text-gray-500">No sample requests yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs text-gray-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Received</th>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Photographer</th>
                <th className="px-4 py-3 font-semibold">Requested studio</th>
                <th className="px-4 py-3 font-semibold">Assigned</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(r.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <Link
                      href={`/admin/samples/${r.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      {r.client_code}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy">
                      {r.photographer_name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {r.business_name ?? r.photographer_email}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {r.requested_team_id
                      ? (teams.get(r.requested_team_id) ?? "—")
                      : "Match me"}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {r.assigned_team_id
                      ? (teams.get(r.assigned_team_id) ?? "—")
                      : "—"}
                    {assigned && r.status === "requested" && !r.assigned_team_id && <QuickAssignSample id={r.id} />}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_TONE[r.status]}`}
                    >
                      {SAMPLE_STATUS_LABELS[r.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
