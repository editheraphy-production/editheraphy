import type { Metadata } from "next";
import Link from "next/link";
import { Clock, XCircle } from "lucide-react";
import { redirect } from "next/navigation";
import { MarketingShell } from "@/components/MarketingShell";
import { PageHero } from "@/components/layout/PageHero";
import { getSessionUser, createServiceClient } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Application status" };

type Application = {
  team_name: string;
  created_at: string;
  status: string;
  review_note: string | null;
};

async function loadApplication(email: string): Promise<Application | null> {
  try {
    const db = createServiceClient();
    const { data } = await db
      .from("edi_partner_applications")
      .select("team_name, created_at, status, review_note")
      .eq("email", email)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return data;
  } catch {
    return null;
  }
}

// Where a signed-in editor lands until their application is decided. This
// exists so signing in while pending is never a login error or a blank portal.
export default async function JoinPendingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/signin?next=/join/pending");

  const application = user.email && user.email_confirmed_at ? await loadApplication(user.email) : null;
  const rejected = application?.status === "rejected";

  return (
    <MarketingShell contentClassName="min-h-screen bg-ep-mint pt-20 pb-24 md:pb-12">
      <PageHero
        eyebrow="Editing teams"
        title={rejected ? "We couldn't take this one forward" : "Your application is with our team"}
        description={
          rejected
            ? "Thanks for applying. Here's where things landed."
            : "We review every editing team before any client work reaches them. You'll hear from us by email."
        }
      />

      <div className="mx-auto max-w-lg px-4 pb-16 sm:px-6">
        <div className="rounded-2xl border border-ep-border bg-white p-6">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
              rejected
                ? "bg-red-50 text-red-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {rejected ? <XCircle size={13} /> : <Clock size={13} />}
            {rejected ? "Not approved" : "Under review"}
          </span>

          {application ? (
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ep-muted">Team</dt>
                <dd className="font-semibold text-ep-navy">
                  {application.team_name}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ep-muted">Submitted</dt>
                <dd className="text-ep-navy">
                  {new Date(application.created_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ep-muted">Signed in as</dt>
                <dd className="truncate text-ep-navy">{user.email}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-5 text-sm text-ep-muted">
              We couldn&apos;t find an application for {user.email}. If you
              applied with a different address, sign in with that one.
            </p>
          )}

          {application?.review_note && (
            <p className="mt-5 rounded-lg bg-ep-surface p-3 text-sm text-ep-navy">
              {application.review_note}
            </p>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-ep-muted">
          Questions?{" "}
          <Link href="/contact" className="font-semibold text-ep-blue">
            Get in touch
          </Link>
        </p>
      </div>
    </MarketingShell>
  );
}
