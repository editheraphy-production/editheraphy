import type { Metadata } from "next";
import { createServiceClient } from "@/lib/supabase-server";
import { ApplicationReviewList } from "@/components/admin/ApplicationReviewList";
import {
  TEAM_SIZE_LABELS,
  EXPERIENCE_LABELS,
  type PartnerApplyInput,
} from "@/lib/validations/partner";

export const metadata: Metadata = { title: "Editor applications" };
export const dynamic = "force-dynamic";

export type ApplicationRow = {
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
};

function label(map: Record<string, string>, key: string): string {
  return map[key] ?? key;
}

export default async function AdminApplicationsPage() {
  let rows: ApplicationRow[] = [];
  let loadError: string | null = null;

  try {
    const db = createServiceClient();
    // Pending first, then most recent — the queue is a worklist, so what needs
    // a decision has to be at the top.
    const { data, error } = await db
      .from("edi_partner_applications")
      .select("*")
      .order("status", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    rows = (data ?? []) as ApplicationRow[];
  } catch (err) {
    loadError =
      err instanceof Error ? err.message : "Could not load applications.";
  }

  const decorated = rows.map((row) => ({
    ...row,
    teamSizeLabel: label(
      TEAM_SIZE_LABELS as Record<string, string>,
      row.team_size as PartnerApplyInput["teamSize"],
    ),
    experienceLabel: label(
      EXPERIENCE_LABELS as Record<string, string>,
      row.experience_years as PartnerApplyInput["experienceYears"],
    ),
  }));

  const pending = decorated.filter((r) => r.status === "pending").length;

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-bold text-navy">Editor applications</h1>
        <p className="mt-1 text-sm text-gray-500">
          {pending > 0
            ? `${pending} waiting for a decision.`
            : "Nothing waiting for a decision."}
        </p>

        {loadError ? (
          <p className="mt-8 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {loadError}
          </p>
        ) : (
          <div className="mt-8">
            <ApplicationReviewList applications={decorated} />
          </div>
        )}
      </div>
    </main>
  );
}
