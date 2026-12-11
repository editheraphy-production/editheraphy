import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getAdminActor } from "@/lib/admin-session";
import { createServiceClient } from "@/lib/supabase-server";
import { worksetsEnabled } from "@/lib/worksets/server";
import { decideWorkset } from "@/lib/worksets/review";

const decision = z.object({
  id: z.uuid(), version: z.coerce.number().int().min(0),
  decision: z.enum(["approve", "return"]),
  reason: z.string().trim().max(1000),
}).refine(({ decision, reason }) => decision === "approve" || Boolean(reason));

async function review(form: FormData) {
  "use server";
  const actor = await getAdminActor();
  if (!actor || !worksetsEnabled()) notFound();
  const input = decision.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/admin/reviews?result=reason");
  const { id, version, decision: action, reason } = input.data;
  try {
    await decideWorkset(createServiceClient(), actor, id, version, action === "return" ? reason : null);
  } catch {
    redirect("/admin/reviews?result=changed");
  }
  redirect("/admin/reviews?result=saved");
}

const pageSize = 20;
const messages: Record<string, string> = {
  saved: "Review decision saved.",
  reason: "Enter a reason before returning a workset.",
  changed: "Could not save the decision. The workset may have changed. Review the latest version before retrying.",
};

type ReviewRow = {
  id: string;
  version: number;
  revision: number;
  status: "quality_check";
  assets: { id: string }[];
  activity: { event: string; text?: string; at: string }[];
  edi_partner_teams: { display_name: string } | null;
};

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ result?: string; page?: string }> }) {
  if (!worksetsEnabled() || !(await getAdminActor())) notFound();
  const { result, page: rawPage } = await searchParams;
  const page = z.coerce.number().int().min(1).max(1000).catch(1).parse(rawPage);
  const from = (page - 1) * pageSize;
  const { data, error } = await createServiceClient().from("edi_worksets")
    .select("id, version, revision, status, assets, activity, edi_partner_teams(display_name)")
    .eq("status", "quality_check").not("team_id", "is", null)
    .order("created_at").order("id").range(from, from + pageSize)
    .overrideTypes<ReviewRow[], { merge: false }>();
  const rows = data?.slice(0, pageSize) ?? [];

  return (
    <main className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy">Editing review queue</h1>
        <p className="mt-1 text-sm text-gray-600">Review submitted studio previews before they reach the photographer.</p>
      </div>
      {result && Object.hasOwn(messages, result) && <p role="status" className="rounded-lg border bg-white p-3">{messages[result]}</p>}
      {error && <p role="alert">Could not load the review queue.</p>}
      {!error && rows.length === 0 && <p>No worksets awaiting review on this page.</p>}
      {rows.map((row) => (
        <article key={row.id} className="space-y-4 rounded-xl border bg-white p-5">
          <div>
            <h2 className="font-bold">{row.edi_partner_teams?.display_name ?? "Assigned studio"}</h2>
            <p className="break-all text-sm text-gray-600">Workset {row.id} · Revision {row.revision + 1} · Awaiting review</p>
          </div>
          <ul className="flex flex-wrap gap-3" aria-label="Watermarked previews">
            {row.assets.map(({ id }, index) => (
              <li key={id}>
                <a className="font-semibold text-blue-700 underline"
                  href={`/api/admin/reviews?${new URLSearchParams({ id: row.id, asset: id, version: String(row.version) })}`}
                  target="_blank" rel="noreferrer">Preview {index + 1}</a>
              </li>
            ))}
          </ul>
          {row.activity.some(({ event, text }) => event === "Returned from quality check" && text) && (
            <div>
              <h3 className="text-sm font-semibold">Prior review notes</h3>
              <ul className="list-disc pl-5 text-sm">
                {row.activity.filter(({ event, text }) => event === "Returned from quality check" && text)
                  .map(({ text, at }) => <li key={at}>{text}</li>)}
              </ul>
            </div>
          )}
          <form action={review} className="space-y-3">
            <input type="hidden" name="id" value={row.id} />
            <input type="hidden" name="version" value={row.version} />
            <label className="block text-sm">
              Reason for returning this workset
              <textarea name="reason" maxLength={1000} rows={2} className="mt-1 block w-full rounded border p-2" />
            </label>
            <div className="flex flex-wrap gap-3">
              <button name="decision" value="approve" disabled={row.assets.length === 0} className="rounded bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Approve previews</button>
              <button name="decision" value="return" className="rounded border px-4 py-2 text-sm font-semibold">Return for changes</button>
            </div>
          </form>
        </article>
      ))}
      <nav className="flex gap-4 text-sm font-semibold text-blue-700" aria-label="Review pages">
        {page > 1 && <Link href={`?page=${page - 1}`}>Previous</Link>}
        {(data?.length ?? 0) > pageSize && <Link href={`?page=${page + 1}`}>Next</Link>}
      </nav>
    </main>
  );
}
