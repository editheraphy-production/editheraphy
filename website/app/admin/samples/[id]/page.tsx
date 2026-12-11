import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";
import { sampleStudios } from "@/lib/sample-studios";
import { safeHref } from "@/lib/safe-url";
import { SampleAdminActions } from "@/components/admin/SampleAdminActions";
import {
  SAMPLE_SERVICE_LABELS,
  SAMPLE_STATUS_LABELS,
  WEEKLY_VOLUME_LABELS,
  type SampleRequestRow,
  type SampleService,
} from "@/lib/samples";

export const metadata: Metadata = { title: "Sample request" };
export const dynamic = "force-dynamic";

function LinkOrDash({ href }: { href: string | null }) {
  const safe = safeHref(href);
  if (!safe) return <span className="text-gray-400">—</span>;
  return (
    <a
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all text-blue-600 hover:underline"
    >
      {safe}
    </a>
  );
}

export default async function AdminSampleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const db = createServiceClient();
  const [{ data }, { data: teamRows }, { data: availableTeams }] = await Promise.all([
    db.from("edi_sample_requests").select("*").eq("id", id).maybeSingle(),
    db
      .from("edi_partner_teams")
      .select("id, display_name, status")
      .order("display_name", { ascending: true }),
    sampleStudios(db),
  ]);
  if (!data) notFound();
  const s = data as SampleRequestRow;
  const teams = (teamRows ?? []) as {
    id: string;
    display_name: string;
    status: string;
  }[];
  const availableIds = new Set(availableTeams?.map((team) => team.id));
  const teamName = (tid: string | null) =>
    tid ? (teams.find((t) => t.id === tid)?.display_name ?? "—") : null;

  const rows: [string, React.ReactNode][] = [
    ["Photographer", `${s.photographer_name} <${s.photographer_email}>`],
    ["Business", s.business_name ?? "—"],
    ["Phone", s.phone ?? "—"],
    ["Volume", s.weekly_volume ? WEEKLY_VOLUME_LABELS[s.weekly_volume] : "—"],
    ["Requested studio", teamName(s.requested_team_id) ?? "Match me"],
    ["Assigned studio", teamName(s.assigned_team_id) ?? "—"],
    [
      "Edits",
      s.services
        .map((x) => SAMPLE_SERVICE_LABELS[x as SampleService] ?? x)
        .join(", "),
    ],
    ["Style notes", s.style_notes ?? "—"],
    ["Original files", <LinkOrDash key="f" href={s.file_link} />],
    ["Team delivery", <LinkOrDash key="t" href={s.team_delivery_link} />],
    ["Team notes", s.team_notes ?? "—"],
    ["Sent to client", <LinkOrDash key="d" href={s.delivered_link} />],
    ["Client feedback", s.client_feedback ?? "—"],
    [
      "Attribution",
      Object.entries(s.attribution ?? {})
        .map(([k, v]) => `${k}=${v}`)
        .join(" · ") || "—",
    ],
    [
      "Photographer review page",
      <LinkOrDash key="p" href={`/samples/${s.public_token}`} />,
    ],
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div>
        <Link
          href="/admin/samples"
          className="text-sm text-gray-500 hover:text-navy"
        >
          ← All samples
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-navy">
          Sample {s.client_code}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {SAMPLE_STATUS_LABELS[s.status]} · received{" "}
          {new Date(s.created_at).toLocaleString("en-US")}
        </p>
        <dl className="mt-6 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {rows.map(([k, v]) => (
            <div
              key={k}
              className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[180px_1fr]"
            >
              <dt className="text-gray-500">{k}</dt>
              <dd className="whitespace-pre-wrap text-navy">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-gray-500">
          The assigned studio sees only the code, edits, style notes and file
          link — never the photographer&apos;s identity.
        </p>
      </div>
      <SampleAdminActions
        sampleId={s.id}
        status={s.status}
        assignedTeamId={s.assigned_team_id}
        requestedTeamId={s.requested_team_id}
        teamDeliveryLink={s.team_delivery_link}
        adminNotes={s.admin_notes}
        teams={teams.map((t) => ({
          id: t.id,
          name: t.display_name,
          active: availableIds.has(t.id),
        }))}
      />
    </div>
  );
}
