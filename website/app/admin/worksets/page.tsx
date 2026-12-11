import { notFound } from "next/navigation";
import { WorksetPortal } from "@/components/worksets/WorksetPortal";
import { worksetsEnabled } from "@/lib/worksets/server";

export const metadata = { title: "Manage worksets" };

export default async function AdminWorksetsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  if (!worksetsEnabled()) notFound();
  const { id } = await searchParams;
  return <WorksetPortal role="admin" id={id} />;
}
