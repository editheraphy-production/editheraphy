import "server-only";
import type { StaffActor } from "@/lib/admin-access";
import type { createServiceClient } from "@/lib/supabase-server";
import { redactContactDetails } from "@/lib/samples";
import { notifyWorkset, WorksetError, type Workset } from "./server";

export async function decideWorkset(
  db: ReturnType<typeof createServiceClient>,
  actor: StaffActor,
  id: string,
  version: number,
  reason: string | null,
) {
  const { data, error } = await db.rpc("edi_staff_review_workset", {
    p_id: id, p_version: version, p_return: reason !== null,
    p_reason: reason === null ? null : redactContactDetails(reason).text,
    p_actor: actor.userId, p_role: actor.role,
  }).maybeSingle<Workset>();
  if (error) throw error;
  if (!data) throw new WorksetError(409, "This workset has changed or is no longer awaiting review.");
  if (reason !== null) {
    await notifyWorkset(db, data, "studio", "Editheraphy quality check requested changes", "qc-return");
  } else {
    await notifyWorkset(db, data, "photographer", data.billing_mode === "invoice"
      ? "Your finished edits are ready" : "Your Editheraphy preview is ready", "preview");
  }
  return data;
}
