import "server-only";
import { createServiceClient, getSessionUser } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";
import { FROM_EMAIL, sendEmail } from "@/lib/resend";
import { SITE_URL } from "@/lib/site-url";
import { teamEditorEmails } from "@/lib/portal-session";
import type { WorksetActor, WorksetActivity, WorksetItem, WorksetPaymentStatus, WorksetStatus } from "./contracts";

type Db = ReturnType<typeof createServiceClient>;
export type Caller = { kind: WorksetActor; userId: string; teamId: string | null; email: string | null };
export type Workset = {
  id: string;
  owner_id: string;
  team_id: string | null;
  contact_email: string;
  title: string;
  file_link: string;
  notes: string;
  items: WorksetItem[];
  total_cents: number;
  due_at: string | null;
  billing_mode: "preview" | "invoice";
  status: WorksetStatus;
  payment_status: WorksetPaymentStatus;
  invoice_id: string | null;
  checkout_key: string | null;
  stripe_session_id: string | null;
  stripe_payment_id: string | null;
  paid_at: string | null;
  assets: { id: string; original: string; preview: string }[];
  asset_versions: { revision: number; published: boolean; assets: Workset["assets"] }[];
  activity: WorksetActivity[];
  revision: number;
  customer_revisions: number;
  version: number;
  created_at: string;
};

export class WorksetError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export function worksetsEnabled() {
  return process.env.WORKSETS_ENABLED === "true";
}

export function requireWorksetsEnabled() {
  if (!worksetsEnabled()) throw new WorksetError(404, "Worksets are unavailable.");
}

export async function worksetCaller(): Promise<Caller> {
  const user = await getSessionUser();
  if (!user?.email || !user.email_confirmed_at) {
    throw new WorksetError(401, "Sign in with a verified email to continue.");
  }
  const ctx = await resolveAccountContext(user);
  if (ctx.role === "admin" || ctx.role === "editor_pending") {
    throw new WorksetError(403, "This account cannot access the workset portal.");
  }
  return {
    kind: ctx.role === "editor" ? "editor" : "photographer",
    userId: user.id,
    teamId: ctx.partnerTeamId,
    email: user.email,
  };
}

// The /api/admin/worksets entry point is protected by the existing operator proxy.
export const adminWorksetCaller: Caller = { kind: "admin", userId: "", teamId: null, email: null };

export function worksetErrorResponse(error: unknown) {
  if (error instanceof WorksetError) return Response.json({ error: error.message }, { status: error.status });
  console.error("[worksets]", error);
  return Response.json({ error: "Could not complete the workset action. Try again." }, { status: 500 });
}

export function canAccessWorkset(row: Workset, caller: Caller): boolean {
  if (caller.kind === "admin") return true;
  if (caller.kind === "photographer") return row.owner_id === caller.userId;
  return caller.teamId !== null && row.team_id === caller.teamId && row.status !== "cancelled";
}

export function canDownloadWorkset(row: Workset, caller: Caller): boolean {
  return caller.kind === "photographer" && row.owner_id === caller.userId &&
    row.status === "preview_ready" && (row.payment_status === "paid" || row.billing_mode === "invoice");
}

export async function getWorkset(db: Db, id: string, caller: Caller) {
  const { data, error } = await db.from("edi_worksets").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  const row = data as Workset | null;
  if (!row || !canAccessWorkset(row, caller)) throw new WorksetError(404, "Workset not found.");
  return row;
}

export function worksetActivity(actor: WorksetActivity["actor"], event: string, text?: string): WorksetActivity {
  return { actor, event, ...(text ? { text } : {}), at: new Date().toISOString() };
}

export async function updateWorkset(db: Db, row: Workset, patch: Partial<Workset>, activity?: WorksetActivity) {
  const { data, error } = await db.from("edi_worksets").update({
    ...patch,
    ...(activity ? { activity: [...row.activity, activity] } : {}),
    version: row.version + 1,
  }).eq("id", row.id).eq("version", row.version).select("*").maybeSingle();
  if (error) throw error;
  if (!data) throw new WorksetError(409, "The workset changed. Refresh and try again.");
  return data as Workset;
}

export async function notifyWorkset(
  db: Db,
  row: Workset,
  audience: "photographer" | "studio" | "operator",
  subject: string,
  event: string,
) {
  if (!process.env.RESEND_API_KEY) return;
  try {
    const to = audience === "photographer" ? [row.contact_email]
      : audience === "studio" && row.team_id ? await teamEditorEmails(db, row.team_id)
        : process.env.LEAD_NOTIFY_EMAIL ? [process.env.LEAD_NOTIFY_EMAIL] : [];
    if (!to.length) return;
    const path = audience === "operator" ? "/admin/worksets" : "/worksets";
    await sendEmail({
      from: FROM_EMAIL,
      to,
      subject,
      text: `Open Editheraphy to view the workset and its latest status.\n${SITE_URL}${path}?id=${row.id}`,
    }, { idempotencyKey: `workset-${row.id}-${event}-${row.version}` });
  } catch (error) {
    console.error("[worksets] Notification failed", error);
  }
}
