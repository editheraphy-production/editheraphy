import Link from "next/link";
import { notFound } from "next/navigation";
import { formatCents } from "@/lib/pricing";
import { getAdminActor } from "@/lib/admin-session";
import { createServiceClient } from "@/lib/supabase-server";
import { worksetsEnabled } from "@/lib/worksets/server";
import { SettleInvoice } from "./SettleInvoice";

export const metadata = { title: "Manage workset invoices" };
const states = { issued: "Issued", overdue: "Overdue", settled: "Settled" } as const;

export default async function AdminInvoices({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  if (!worksetsEnabled() || (await getAdminActor())?.role !== "admin") notFound();
  const params = await searchParams;
  const status = params.status === "overdue" || params.status === "settled" ? params.status : "issued";
  const value = Number(params.page);
  const page = Number.isSafeInteger(value) && value > 0 && value <= 1_000_000 ? value : 1;
  const offset = (page - 1) * 30;
  const today = new Date().toISOString().slice(0, 10);
  let query = createServiceClient().from("edi_workset_invoices")
    .select("id, number, total_cents, due_on, paid_at, edi_worksets(id, title)")
    .order("due_on", { ascending: status !== "settled" }).order("id").range(offset, offset + 30);
  if (status === "settled") {
    query = query.not("paid_at", "is", null);
  } else {
    query = query.is("paid_at", null);
    query = status === "overdue" ? query.lt("due_on", today) : query.gte("due_on", today);
  }
  const { data, error } = await query;
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Invoices</h1>
      <nav aria-label="Invoice status" className="flex flex-wrap gap-4 text-sm font-semibold text-blue-700">
        {Object.entries(states).map(([key, label]) => (
          <Link key={key} href={`?status=${key}`} aria-current={status === key ? "page" : undefined}
            className={status === key ? "underline" : "hover:underline"}>{label}</Link>
        ))}
        <Link href="/admin/worksets">Billing terms and invoice issuance</Link>
      </nav>
      {error && <p role="alert">Could not load invoices.</p>}
      {data?.length === 0 && <p>No invoices in this view.</p>}
      <ul className="space-y-3">
        {data?.slice(0, 30).map((invoice) => (
          <li key={invoice.id} className="space-y-2 rounded-lg border bg-white p-4">
            <h2 className="font-semibold">Invoice #{invoice.number} · {formatCents(invoice.total_cents)} USD</h2>
            <p className="text-sm">Due {invoice.due_on}{invoice.paid_at && ` · Paid ${invoice.paid_at.slice(0, 10)}`}</p>
            <ul className="space-y-1 text-sm text-blue-700">
              {invoice.edi_worksets.map((workset) => (
                <li key={workset.id}><Link href={`/admin/worksets?id=${workset.id}`}>{workset.title}</Link></li>
              ))}
            </ul>
            {!invoice.paid_at && <SettleInvoice invoiceId={invoice.id} />}
          </li>
        ))}
      </ul>
      <nav aria-label="Invoice pages" className="flex gap-4 text-sm font-semibold text-blue-700">
        {page > 1 && <Link href={`?status=${status}&page=${page - 1}`}>Previous page</Link>}
        {data && data.length > 30 && <Link href={`?status=${status}&page=${page + 1}`}>Next page</Link>}
      </nav>
    </main>
  );
}
