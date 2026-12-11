import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { z } from "zod";
import { MarketingPage } from "@/components/layout/MarketingPage";
import { SampleDecisionForm } from "@/components/samples/SampleDecisionForm";
import { PortalLinkButton } from "@/components/samples/PortalLinkButton";
import { createServiceClient } from "@/lib/supabase-server";
import { safeHref } from "@/lib/safe-url";
import {
  SAMPLE_CLIENT_STATUS,
  SAMPLE_SERVICE_LABELS,
  type SampleService,
  type SampleStatus,
} from "@/lib/samples";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Your free sample — Editheraphy",
  robots: { index: false, follow: false },
};

const STEPS: { key: SampleStatus[]; label: string }[] = [
  { key: ["requested"], label: "Received" },
  { key: ["assigned", "changes_requested"], label: "Editing" },
  { key: ["team_delivered"], label: "Quality check" },
  { key: ["sent_to_client"], label: "Your review" },
  { key: ["approved"], label: "Matched" },
];

export default async function SampleStatusPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!z.string().uuid().safeParse(token).success) notFound();

  let db;
  try {
    db = createServiceClient();
  } catch {
    notFound();
  }

  // Photographer's own view — explicit columns, no internal/admin fields.
  const { data: sample } = await db
    .from("edi_sample_requests")
    .select(
      "status, client_code, photographer_name, file_link, services, delivered_link, assigned_team_id, requested_team_id, created_at",
    )
    .eq("public_token", token)
    .maybeSingle();
  if (!sample) notFound();

  const teamId = sample.assigned_team_id ?? sample.requested_team_id;
  const { data: team } = teamId
    ? await db
        .from("edi_partner_teams")
        .select("display_name")
        .eq("id", teamId)
        .maybeSingle()
    : { data: null };

  const status = sample.status as SampleStatus;
  const currentIdx = STEPS.findIndex((s) => s.key.includes(status));
  const delivered = safeHref(sample.delivered_link);
  const original = safeHref(sample.file_link);
  const showDelivered =
    delivered &&
    ["sent_to_client", "approved", "changes_requested"].includes(status);

  return (
    <MarketingPage
      eyebrow={`Client code ${sample.client_code}`}
      title={`Hi ${sample.photographer_name.split(" ")[0]}, here's your sample`}
      description={SAMPLE_CLIENT_STATUS[status]}
    >
      {currentIdx >= 0 && (
        <ol className="grid grid-cols-5 gap-2" aria-label="Sample progress">
          {STEPS.map((s, i) => (
            <li key={s.label} className="text-center">
              <span
                className={`mx-auto block h-2 rounded-full ${
                  i <= currentIdx ? "bg-ep-teal" : "bg-ep-border"
                }`}
              />
              <span
                className={`mt-2 block text-xs ${
                  i === currentIdx
                    ? "font-semibold text-ep-navy"
                    : "text-ep-muted"
                }`}
              >
                {s.label}
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="ep-proof-card p-6">
          <h2 className="font-bold text-ep-navy">Your request</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-ep-muted">Studio</dt>
              <dd className="font-medium text-ep-navy">
                {team?.display_name ?? "Being matched by Editheraphy"}
              </dd>
            </div>
            <div>
              <dt className="text-ep-muted">Edits</dt>
              <dd className="text-ep-navy">
                {(sample.services as string[])
                  .map((s) => SAMPLE_SERVICE_LABELS[s as SampleService] ?? s)
                  .join(", ")}
              </dd>
            </div>
            {original && (
              <div>
                <dt className="text-ep-muted">Your originals</dt>
                <dd>
                  <a
                    href={original}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-ep-blue hover:underline"
                  >
                    Open folder <ExternalLink size={13} aria-hidden />
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section className="ep-proof-card p-6">
          <h2 className="font-bold text-ep-navy">Edited sample</h2>
          {showDelivered ? (
            <a
              href={delivered}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary mt-4 inline-flex items-center gap-2"
            >
              View edited photos <ExternalLink size={15} aria-hidden />
            </a>
          ) : (
            <p className="mt-4 text-sm text-ep-muted">
              We&apos;ll email you the moment it passes quality check — usually
              within 24 hours.
            </p>
          )}
          <p className="mt-4 flex items-start gap-2 text-xs text-ep-muted">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-ep-teal"
              aria-hidden
            />
            The studio only knows you as {sample.client_code}. Your details stay
            with Editheraphy.
          </p>
        </section>
      </div>

      {status === "sent_to_client" && (
        <section className="ep-proof-card mt-6 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-ep-navy">
            Happy with the edit?
          </h2>
          <p className="mt-1 text-sm text-ep-muted">
            Approve to be matched with {team?.display_name ?? "this studio"} —
            every future order goes to the same team so your look stays
            consistent.
          </p>
          <div className="mt-6">
            <SampleDecisionForm token={token} />
          </div>
        </section>
      )}

      {status === "approved" && (
        <section className="ep-proof-card mt-6 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-ep-navy">
            You&apos;re matched 🎉
          </h2>
          <p className="mt-1 text-sm text-ep-muted">
            We&apos;ve emailed you a one-click link to your portal, where you
            can send new shoots and message{" "}
            {team?.display_name ?? "your studio"} directly. Orders you place go
            to the same studio automatically.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/order" className="btn-primary">
              Place your first order
            </Link>
            <Link href="/signin" className="btn-outline">
              Sign in to the portal
            </Link>
            <PortalLinkButton token={token} />
          </div>
        </section>
      )}
    </MarketingPage>
  );
}
