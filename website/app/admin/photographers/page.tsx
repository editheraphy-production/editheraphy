import Link from "next/link";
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
  searchParams: Promise<{ page?: string }>;
}) {
  const value = Number((await searchParams).page);
  const page = Number.isSafeInteger(value) && value > 0 && value <= 1_000_000 ? value : 1;
  const start = (page - 1) * pageSize;
  const result = await createServiceClient()
    .from("edi_partner_clients")
    .select("id, business_name, contact_email, code_name, auth_user_id, created_at, edi_partner_teams(display_name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id")
    .range(start, start + pageSize - 1)
    .overrideTypes<Photographer[], { merge: false }>();

  return (
    <main>
      <h1 className="text-2xl font-bold text-navy">Photographers</h1>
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
              </li>
            ))}
          </ul>
          <nav aria-label="Photographer pages" className="mt-5 flex gap-4 text-sm font-semibold text-blue-700">
            {page > 1 && <Link href={`?page=${page - 1}`}>Previous page</Link>}
            {start + pageSize < (result.count ?? 0) && <Link href={`?page=${page + 1}`}>Next page</Link>}
          </nav>
        </>
      )}
    </main>
  );
}
