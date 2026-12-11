import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getAdminActor } from "@/lib/admin-session";
import { worksetsEnabled } from "@/lib/worksets/server";
import { createServiceClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
const pageSize = 50;
type Photographer = {
  id: string;
  business_name: string;
  contact_email: string | null;
  code_name: string;
  auth_user_id: string | null;
  edi_partner_teams: { display_name: string } | null;
};

export default async function AdminPhotographers({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; team?: string; login?: string }>;
}) {
  if ((await getAdminActor())?.role !== "admin") notFound();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const team = params.team === "unassigned" || z.uuid().safeParse(params.team).success ? params.team! : "";
  const login = params.login === "linked" || params.login === "pending" ? params.login : "";
  const value = Number(params.page);
  const page = Number.isSafeInteger(value) && value > 0 && value <= 1_000_000 ? value : 1;
  const start = (page - 1) * pageSize;
  const db = createServiceClient();
  let query = db
    .from("edi_partner_clients")
    .select("id, business_name, contact_email, code_name, auth_user_id, created_at, edi_partner_teams(display_name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id")
    .range(start, start + pageSize - 1);
  if (q) query = query.ilike("business_name", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  if (team === "unassigned") query = query.is("partner_team_id", null);
  else if (team) query = query.eq("partner_team_id", team);
  if (login === "linked") query = query.not("auth_user_id", "is", null);
  if (login === "pending") query = query.is("auth_user_id", null);
  const [result, studios] = await Promise.all([
    query.overrideTypes<Photographer[], { merge: false }>(),
    db.from("edi_partner_teams").select("id, display_name").order("display_name"),
  ]);
  const pageLink = (page: number) => `?${new URLSearchParams({ q, team, login, page: String(page) })}`;

  return (
    <main>
      <h1 className="text-2xl font-bold text-navy">Photographers</h1>
      <form className="mt-4 flex flex-wrap items-end gap-3 text-sm">
        <label>Business name<input name="q" defaultValue={q} maxLength={100} className="block rounded border p-2" /></label>
        <label>Studio<select name="team" defaultValue={team} className="block rounded border p-2">
          <option value="">All studios</option>
          <option value="unassigned">Unassigned</option>
          {studios.data?.map((studio) => <option key={studio.id} value={studio.id}>{studio.display_name}</option>)}
        </select></label>
        <label>Login status<select name="login" defaultValue={login} className="block rounded border p-2">
          <option value="">Any login status</option><option value="linked">Linked</option><option value="pending">Pending</option>
        </select></label>
        <button className="rounded border bg-white px-3 py-2 font-semibold">Filter</button>
      </form>
      {result.error ? (
        <p role="alert" className="mt-4 text-red-700">Could not load photographer profiles.</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-gray-600">{result.count} profiles</p>
          {result.data.length === 0 && <p className="mt-4">No photographer profiles on this page.</p>}
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {result.data.map((client) => (
              <li key={client.id} className="min-w-0 rounded-xl border bg-white p-4">
                <h2 className="break-words font-bold text-navy">{client.business_name}</h2>
                <p className="break-words text-sm text-gray-600">{client.contact_email ?? "No contact email"}</p>
                <p className="mt-2 text-sm">{client.code_name} · {client.auth_user_id ? "Login linked" : "Login pending"}</p>
                <p className="text-sm">{client.edi_partner_teams?.display_name ?? "Studio match pending"}</p>
                {client.auth_user_id && worksetsEnabled() && (
                  <Link href={`/admin/worksets?owner=${client.auth_user_id}`} className="text-sm font-semibold text-blue-700">View worksets</Link>
                )}
              </li>
            ))}
          </ul>
          <nav aria-label="Photographer pages" className="mt-5 flex gap-4 text-sm font-semibold text-blue-700">
            {page > 1 && <Link href={pageLink(page - 1)}>Previous page</Link>}
            {start + pageSize < (result.count ?? 0) && <Link href={pageLink(page + 1)}>Next page</Link>}
          </nav>
        </>
      )}
    </main>
  );
}
