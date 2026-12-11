import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminActor } from "@/lib/admin-session";
import { createServiceClient } from "@/lib/supabase-server";

export const metadata = { title: "Admin audit log" };

export default async function AdminAudit({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  if ((await getAdminActor())?.role !== "admin") notFound();
  const requested = Number((await searchParams).page);
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 1_000_000 ? requested : 1;
  const offset = (page - 1) * 50;
  const { data, error } = await createServiceClient().from("edi_admin_audit")
    .select("id, actor_id, actor_role, action, subject_id, created_at")
    .order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + 50);

  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Audit log</h1>
      {error && <p role="alert">Could not load the audit log.</p>}
      {data?.length === 0 && <p>No audit entries on this page.</p>}
      <ul className="space-y-2">
        {data?.slice(0, 50).map((entry) => (
          <li key={entry.id} className="break-words rounded-lg border bg-white p-4 text-sm">
            <h2 className="font-semibold capitalize">{entry.action.replaceAll("_", " ")}</h2>
            <p>Record {entry.subject_id}</p>
            <p>{entry.actor_role === "admin" ? "Main admin" : "Editor reviewer"} · {entry.actor_id ?? "Shared login"}</p>
            <time dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleString("en-US", { timeZone: "UTC" })} UTC</time>
          </li>
        ))}
      </ul>
      <nav aria-label="Audit pages" className="flex gap-4 text-sm font-semibold text-blue-700">
        {page > 1 && <Link href={`?page=${page - 1}`}>Previous page</Link>}
        {data && data.length > 50 && <Link href={`?page=${page + 1}`}>Next page</Link>}
      </nav>
    </main>
  );
}
