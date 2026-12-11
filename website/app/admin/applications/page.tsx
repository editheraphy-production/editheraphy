import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminActor } from "@/lib/admin-session";
import { createServiceClient } from "@/lib/supabase-server";
import { StudioAvailability } from "@/components/admin/StudioAvailability";
import type { StudioAvailability as Availability } from "@/lib/studio-availability";
import { ApplicationReviewList } from "@/components/admin/ApplicationReviewList";
import { TEAM_SIZE_LABELS, EXPERIENCE_LABELS } from "@/lib/validations/partner";

export const metadata: Metadata = { title: "Editor applications" };
export const dynamic = "force-dynamic";

const statuses = [
  { value: "pending", label: "Awaiting review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All applications" },
] as const;
const pageSize = 25;

type ApplicationRow = {
  id: string;
  created_at: string;
  team_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  portfolio_link: string;
  team_size: string;
  experience_years: string;
  message: string | null;
  status: "pending" | "approved" | "rejected";
  reviewed_at: string | null;
  review_note: string | null;
  edi_partner_teams: { display_name: string; bio: string | null } | null;
};

function queueHref(status: string, page = 1) {
  return `/admin/applications?status=${status}&page=${page}`;
}

export default async function AdminApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  if (!(await getAdminActor())) redirect("/admin/login");
  const params = await searchParams;
  const status = statuses.find(({ value }) => value === params.status) ?? statuses[0];
  const requestedPage = Number(params.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    && requestedPage <= Math.floor(Number.MAX_SAFE_INTEGER / pageSize)
    ? requestedPage : 1;
  const start = (page - 1) * pageSize;
  let rows: ApplicationRow[] = [];
  let studios: { id: string; display_name: string; availability: Availability }[] = [];
  let count = 0;
  let loadError = false;

  try {
    const db = createServiceClient();
    let query = db
      .from("edi_partner_applications")
      .select("id, created_at, team_name, contact_name, email, phone, portfolio_link, team_size, experience_years, message, status, reviewed_at, review_note, edi_partner_teams(display_name, bio)", { count: "exact" });
    if (status.value !== "all") query = query.eq("status", status.value);
    const [result, teamResult] = await Promise.all([
      query.order("created_at", { ascending: false }).order("id", { ascending: false })
        .range(start, start + pageSize - 1).overrideTypes<ApplicationRow[], { merge: false }>(),
      db.from("edi_partner_teams").select("id, display_name, availability").eq("status", "active").order("display_name"),
    ]);
    studios = teamResult.data ?? [];
    if (result.error) throw result.error;
    rows = result.data;
    count = result.count ?? 0;
  } catch (error) {
    console.error("[admin/applications] could not load queue", error);
    loadError = true;
  }

  const decorated = rows.map((row) => ({
    ...row,
    teamSizeLabel: (TEAM_SIZE_LABELS as Record<string, string>)[row.team_size] ?? row.team_size,
    experienceLabel: (EXPERIENCE_LABELS as Record<string, string>)[row.experience_years] ?? row.experience_years,
  }));

  return (
    <main className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-bold text-navy">Editor applications</h1>
      <p className="mt-1 text-sm text-gray-600">
        Review submissions from solo editors and studios, open their portfolios, and email feedback.
      </p>

      <StudioAvailability studios={studios} />

      <nav aria-label="Filter applications" className="mt-6 flex flex-wrap gap-2">
        {statuses.map((tab) => (
          <Link
            key={tab.value}
            href={queueHref(tab.value)}
            aria-current={tab.value === status.value ? "page" : undefined}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold ${tab.value === status.value
              ? "border-navy bg-navy text-white"
              : "border-gray-200 bg-white text-gray-700 hover:bg-gray-100"}`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {loadError ? (
        <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Could not load applications. Refresh the page to try again.
        </p>
      ) : (
        <div className="mt-5">
          <p className="mb-3 text-sm text-gray-600">
            {count} {count === 1 ? "application" : "applications"}
          </p>
          {rows.length ? <ApplicationReviewList applications={decorated} /> : (
            <p className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-600">
              {status.value === "pending" && page === 1 ? "No applications awaiting review." : "No applications on this page."}
            </p>
          )}
          {(page > 1 || start + pageSize < count) && (
            <nav aria-label="Application pages" className="mt-5 flex gap-4 text-sm font-semibold text-blue-700">
              {page > 1 && <Link href={queueHref(status.value, page - 1)}>Previous page</Link>}
              {start + pageSize < count && <Link href={queueHref(status.value, page + 1)}>Next page</Link>}
            </nav>
          )}
        </div>
      )}
    </main>
  );
}
