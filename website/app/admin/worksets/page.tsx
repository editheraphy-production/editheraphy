import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { WorksetPortal } from "@/components/worksets/WorksetPortal";
import { getAdminActor } from "@/lib/admin-session";
import { createServiceClient } from "@/lib/supabase-server";
import { worksetsEnabled } from "@/lib/worksets/server";
import type { WorksetStatus } from "@/lib/worksets/contracts";

export const metadata = { title: "Manage worksets" };
const labels: Record<WorksetStatus, string> = {
  received: "Received", editing: "Editing", quality_check: "Quality check", preview_ready: "Preview ready", cancelled: "Cancelled",
};

export default async function AdminWorksetsPage({
  searchParams,
}: { searchParams: Promise<{ id?: string; status?: string; team?: string; owner?: string }> }) {
  if (!worksetsEnabled() || (await getAdminActor())?.role !== "admin") notFound();
  const params = await searchParams;
  const filters = new URLSearchParams();
  const status = typeof params.status === "string" && Object.hasOwn(labels, params.status) ? params.status : "";
  const team = params.team === "unassigned" || z.uuid().safeParse(params.team).success ? params.team! : "";
  const owner = z.uuid().safeParse(params.owner).success ? params.owner : undefined;
  if (status) filters.set("status", status);
  if (team) filters.set("team", team);
  if (owner) filters.set("owner", owner);
  const filterQuery = filters.toString();
  const studios = await createServiceClient().from("edi_partner_teams").select("id, display_name").order("display_name");

  return (
    <>
      <form className="mx-auto mb-5 flex max-w-5xl flex-wrap items-end gap-3 text-sm">
        {owner && <input type="hidden" name="owner" value={owner} />}
        <label>Workset status<select name="status" defaultValue={status} className="block rounded border p-2">
          <option value="">All statuses</option>
          {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Studio<select name="team" defaultValue={team} className="block rounded border p-2">
          <option value="">All studios</option><option value="unassigned">Unassigned</option>
          {studios.data?.map((studio) => <option key={studio.id} value={studio.id}>{studio.display_name}</option>)}
        </select></label>
        <button className="rounded border bg-white px-3 py-2 font-semibold">Filter</button>
        {filterQuery && <Link className="px-3 py-2 font-semibold text-blue-700" href="/admin/worksets">Clear filters</Link>}
      </form>
      <WorksetPortal key={filterQuery} role="admin" id={params.id} filterQuery={filterQuery} />
    </>
  );
}
