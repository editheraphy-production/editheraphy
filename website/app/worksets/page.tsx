import { notFound, redirect } from "next/navigation";
import { MarketingShell } from "@/components/MarketingShell";
import { WorksetPortal } from "@/components/worksets/WorksetPortal";
import { worksetCaller, WorksetError, worksetsEnabled } from "@/lib/worksets/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Photo worksets" };

export default async function WorksetsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; payment?: string; new?: string }>;
}) {
  if (!worksetsEnabled()) notFound();
  const params = await searchParams;
  let caller;
  try {
    caller = await worksetCaller();
  } catch (error) {
    if (error instanceof WorksetError && error.status === 401) {
      const next = params.id ? `/worksets?id=${encodeURIComponent(params.id)}`
        : params.new === "1" ? "/worksets?new=1" : "/worksets";
      redirect(`/signin?next=${encodeURIComponent(next)}`);
    }
    if (error instanceof WorksetError) notFound();
    throw error;
  }
  return (
    <MarketingShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <WorksetPortal role={caller.kind} id={params.id} newWorkset={params.new === "1"} paymentReturn={params.payment === "return"} />
      </div>
    </MarketingShell>
  );
}
