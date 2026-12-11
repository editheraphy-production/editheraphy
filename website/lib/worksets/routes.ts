import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";
import { calculateOrderTotal, SERVICE_PRICES_CENTS } from "@/lib/pricing";
import { redactContactDetails } from "@/lib/samples";
import {
  WorksetAction, WorksetBillingAction, WorksetInput, WORKSET_IMAGE_BUCKET, WORKSET_PREVIEW_BUCKET, WORKSET_PHOTO_LIMIT,
} from "./contracts";
import {
  canDownloadWorkset, getWorkset, notifyWorkset, requireWorksetsEnabled, updateWorkset, worksetActivity, WorksetError, type Caller, type Workset,
} from "./server";
import { originalPath, prepareWorksetImage } from "./images";
import { closeWorksetCheckout, reconcileWorksetPayment, startWorksetCheckout } from "./payments";

type Db = ReturnType<typeof createServiceClient>;
const ROW_LIMIT = 50;

function assertAllowed(condition: unknown, message: string): asserts condition {
  if (!condition) throw new WorksetError(409, message);
}

async function jsonBody(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    throw new WorksetError(415, "Use a JSON request.");
  }
  return request.json().catch(() => null);
}

function publicWorkset(row: Workset, caller: Caller) {
  const canDownload = canDownloadWorkset(row, caller);
  const staff = caller.kind !== "photographer";
  return {
    id: row.id,
    ...(caller.kind === "admin" ? { ownerId: row.owner_id, ownerEmail: row.contact_email } : {}),
    title: row.title,
    teamId: row.team_id,
    status: row.status,
    paymentStatus: staff && caller.kind !== "admin" ? undefined : row.payment_status,
    billingMode: caller.kind !== "editor" ? row.billing_mode : undefined,
    totalCents: caller.kind !== "editor" ? row.total_cents : undefined,
    dueAt: row.due_at,
    createdAt: row.created_at,
    items: row.items.map(({ serviceType, quantity }) => ({ serviceType, quantity })),
    fileLink: row.file_link,
    notes: row.notes,
    customerRevisions: row.customer_revisions,
    priorPreviews: row.asset_versions
      .filter((version) => staff || version.published)
      .map(({ revision, assets }) => ({ revision, assets: assets.map(({ id }) => ({ id })) })),
    ...(caller.kind !== "editor" ? { invoiceId: row.invoice_id, paidAt: row.paid_at } : {}),
    activity: row.activity,
    assets: row.status === "preview_ready" || staff ? row.assets.map(({ id }) => ({ id })) : [],
    canDownload,
  };
}

async function readWorksets(request: Request, db: Db, caller: Caller) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const page = z.coerce.number().int().min(1).max(1000).catch(1).parse(url.searchParams.get("page") ?? 1);
  if (id) {
    if (!z.string().uuid().safeParse(id).success) throw new WorksetError(404, "Workset not found.");
    let row = await getWorkset(db, id, caller);
    if (caller.kind === "photographer" && url.searchParams.get("payment") === "return") {
      if (await reconcileWorksetPayment(row)) row = await getWorkset(db, id, caller);
    }
    const assetId = url.searchParams.get("asset");
    if (assetId) {
      const download = url.searchParams.get("download") === "true";
      const current = row.assets.find(({ id }) => id === assetId);
      const prior = row.asset_versions
        .filter((version) => caller.kind !== "photographer" || version.published)
        .flatMap((version) => version.assets)
        .find(({ id }) => id === assetId);
      const asset = download
        ? canDownloadWorkset(row, caller) ? current : undefined
        : caller.kind !== "photographer" || row.status === "preview_ready" ? current ?? prior : prior;
      if (!asset) {
        throw new WorksetError(404, "File not available.");
      }
      const { data, error } = await db.storage.from(download ? WORKSET_IMAGE_BUCKET : WORKSET_PREVIEW_BUCKET)
        .createSignedUrl(download ? asset.original : asset.preview, 300, download ? { download: true } : undefined);
      if (error || !data) throw error ?? new Error("Could not sign image");
      return new Response(null, {
        status: 302,
        headers: { Location: data.signedUrl, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
      });
    }
    return Response.json(publicWorkset(row, caller), { headers: { "Cache-Control": "private, no-store" } });
  }

  let query = db.from("edi_worksets").select("*").order("created_at", { ascending: false }).order("id", { ascending: false })
    .range((page - 1) * ROW_LIMIT, page * ROW_LIMIT);
  if (caller.kind === "photographer") query = query.eq("owner_id", caller.userId);
  if (caller.kind === "editor") {
    if (!caller.teamId) throw new WorksetError(403, "No studio is assigned to this account.");
    query = query.eq("team_id", caller.teamId).neq("status", "cancelled");
  }
  const { data, error } = await query;
  if (error) throw error;
  const rows = (data ?? []) as Workset[];

  let invoices: unknown[] = [];
  let style: string | null = null;
  let teamName: string | null = null;
  let invoiceEnabled = false;
  if (caller.kind !== "editor") {
    let invoiceQuery = db.from("edi_workset_invoices")
      .select("id, number, total_cents, due_on, paid_at, edi_worksets(id, title, total_cents)")
      .order("number", { ascending: false }).range((page - 1) * ROW_LIMIT, page * ROW_LIMIT - 1);
    if (caller.kind === "photographer") invoiceQuery = invoiceQuery.eq("owner_id", caller.userId);
    const result = await invoiceQuery;
    if (result.error) throw result.error;
    invoices = result.data ?? [];
  }
  if (caller.kind === "photographer") {
    const [profile, team, billing] = await Promise.all([
      db.from("edi_partner_clients").select("default_style_preset").eq("auth_user_id", caller.userId).maybeSingle(),
      caller.teamId ? db.from("edi_partner_teams").select("display_name").eq("id", caller.teamId).maybeSingle() : null,
      db.from("edi_workset_billing").select("mode").eq("owner_id", caller.userId).maybeSingle(),
    ]);
    if (profile.error || team?.error || billing.error) throw profile.error ?? team?.error ?? billing.error;
    style = profile.data?.default_style_preset ?? null;
    teamName = team?.data?.display_name ?? null;
    invoiceEnabled = Boolean(billing.data);
  }

  const teams = caller.kind === "admin"
    ? await db.from("edi_partner_teams").select("id, display_name").eq("status", "active").order("display_name")
    : null;
  if (teams?.error) throw teams.error;
  return Response.json({
    rows: rows.slice(0, ROW_LIMIT).map((row) => publicWorkset(row, caller)),
    hasMore: rows.length > ROW_LIMIT, invoices, style, teamName, invoiceEnabled, teams: teams?.data ?? [],
  }, { headers: { "Cache-Control": "private, no-store" } });
}

async function createWorkset(db: Db, caller: Caller, body: unknown) {
  if (caller.kind !== "photographer" || !caller.email) throw new WorksetError(403, "Photographer access required.");
  const parsed = WorksetInput.safeParse(body);
  if (!parsed.success) throw new WorksetError(400, parsed.error.issues[0]?.message ?? "Enter the workset details.");
  const { data: terms, error: termsError } = await db.from("edi_workset_billing").select("mode")
    .eq("owner_id", caller.userId).maybeSingle();
  if (termsError) throw termsError;
  const invoice = Boolean(terms && caller.teamId);
  if (!invoice && parsed.data.items.reduce((sum, item) => sum + item.quantity, 0) > WORKSET_PHOTO_LIMIT) {
    throw new WorksetError(400, `The preview-first pilot supports up to ${WORKSET_PHOTO_LIMIT} photo edits per workset.`);
  }
  const { totalCents } = calculateOrderTotal(parsed.data.items, false);
  assertAllowed(totalCents <= 1_000_000, "The workset exceeds the order maximum. Contact the studio.");
  const { data, error } = await db.from("edi_worksets").insert({
    owner_id: caller.userId,
    team_id: caller.teamId,
    contact_email: caller.email,
    title: redactContactDetails(parsed.data.title).text,
    file_link: parsed.data.fileLink,
    notes: redactContactDetails(parsed.data.specialNotes ?? "").text,
    items: parsed.data.items.map((item) => ({ ...item, unitPriceCents: SERVICE_PRICES_CENTS[item.serviceType] })),
    total_cents: totalCents,
    billing_mode: invoice ? "invoice" : "preview",
    activity: [worksetActivity("photographer", "Workset submitted")],
  }).select("*").single();
  if (error?.code === "23505") throw new WorksetError(409, "Finish or cancel your open unpaid workset before submitting another.");
  if (error) throw error;
  const row = data as Workset;
  await Promise.all([
    notifyWorkset(db, row, "photographer", "We received your Editheraphy workset", "received"),
    notifyWorkset(db, row, row.team_id ? "studio" : "operator", "New Editheraphy workset", "received"),
  ]);
  return Response.json(publicWorkset(row, caller), { status: 201 });
}

async function notifyInvoice(db: Db, invoiceId: string, subject: string, event: string) {
  try {
    const { data, error } = await db.from("edi_worksets").select("*")
      .eq("invoice_id", invoiceId).order("id").limit(1).maybeSingle();
    if (error) throw error;
    if (data) await notifyWorkset(db, data as Workset, "photographer", subject, event);
  } catch (error) {
    console.error("[worksets] Invoice notification failed", error);
  }
}

async function handleBilling(db: Db, caller: Caller, body: unknown) {
  if (caller.kind !== "admin") throw new WorksetError(403, "Operator access required.");
  const parsed = WorksetBillingAction.safeParse(body);
  if (!parsed.success) throw new WorksetError(400, "Enter valid invoice details.");
  const action = parsed.data;
  if (action.action === "enable_invoice") {
    const { data, error } = await db.from("edi_partner_clients").select("partner_team_id")
      .eq("auth_user_id", action.ownerId).maybeSingle();
    if (error) throw error;
    assertAllowed(data?.partner_team_id, "Only a matched photographer can be approved for invoices.");
    const result = await db.from("edi_workset_billing").upsert({ owner_id: action.ownerId, mode: "invoice", terms_days: action.termsDays });
    if (result.error) throw result.error;
    return Response.json({ ok: true });
  }

  if (action.action === "issue_invoice") {
    const { data, error } = await db.rpc("edi_issue_workset_invoice", { p_owner: action.ownerId, p_ids: action.ids });
    if (error) {
      if (error.code === "P0001") throw new WorksetError(409, "Only ready, unbilled worksets from the same approved photographer can be invoiced.");
      throw error;
    }
    if (typeof data === "string") await notifyInvoice(db, data, "Your Editheraphy workset invoice is ready", "invoice");
    return Response.json({ invoiceId: data });
  }

  const { data, error } = await db.rpc("edi_settle_workset_invoice", { p_invoice: action.invoiceId });
  if (error) throw error;
  assertAllowed(data, "Invoice is missing or already settled.");
  await notifyInvoice(db, action.invoiceId, "Editheraphy recorded your invoice payment", "invoice-paid");
  return Response.json({ ok: true });
}

async function actOnWorkset(db: Db, caller: Caller, id: string, body: unknown) {
  if (!z.string().uuid().safeParse(id).success) throw new WorksetError(404, "Workset not found.");
  const parsed = WorksetAction.safeParse(body);
  if (!parsed.success) throw new WorksetError(400, "Enter valid workset details.");
  const row = await getWorkset(db, id, caller);
  const action = parsed.data;
  const staff = caller.kind !== "photographer";
  const admin = caller.kind === "admin";
  const at = (event: string, text?: string) => worksetActivity(caller.kind, event, text);
  const commit = async (patch: Partial<Workset>, event: string, text?: string) => {
    const changed = await updateWorkset(db, row, patch, at(event, text));
    return changed;
  };

  assertAllowed(row.status !== "cancelled", "This workset is cancelled.");
  switch (action.action) {
    case "assign": {
      assertAllowed(admin && row.status === "received", "Assign a studio before editing starts.");
      const { data, error } = await db.from("edi_partner_teams").select("id")
        .eq("id", action.teamId).eq("status", "active").maybeSingle();
      if (error) throw error;
      assertAllowed(data, "Choose an active studio.");
      const changed = await commit({ team_id: action.teamId, due_at: action.dueAt ?? null }, "Studio assigned");
      await notifyWorkset(db, changed, "studio", "Editheraphy assigned a workset", "assigned");
      return Response.json(publicWorkset(changed, caller));
    }
    case "start": {
      assertAllowed(staff && row.team_id && row.status === "received", "This workset is not ready to start.");
      return Response.json(publicWorkset(await commit({ status: "editing" }, "Editing started"), caller));
    }
    case "message": {
      const text = redactContactDetails(action.text).text;
      const changed = await commit({}, "Message", text);
      await notifyWorkset(db, changed, staff ? "photographer" : row.team_id ? "studio" : "operator", "New message on your Editheraphy workset", "message");
      return Response.json(publicWorkset(changed, caller));
    }
    case "upload": {
      assertAllowed(staff && row.status === "editing" && row.assets.length < (row.billing_mode === "invoice" ? 150 : WORKSET_PHOTO_LIMIT), "This workset cannot accept more photos.");
      const fileId = randomUUID();
      const path = originalPath(row, fileId, action.mediaType);
      const { data, error } = await db.storage.from(WORKSET_IMAGE_BUCKET).createSignedUploadUrl(path, { upsert: false });
      if (error || !data) throw error ?? new Error("Could not create upload link");
      return Response.json({ fileId, path, token: data.token, revision: row.revision });
    }
    case "prepare": {
      assertAllowed(staff && row.status === "editing" && action.revision === row.revision, "Upload into the current editing version.");
      if (row.assets.some((asset) => asset.id === action.fileId)) return Response.json(publicWorkset(row, caller));
      assertAllowed(row.assets.length < (row.billing_mode === "invoice" ? 150 : WORKSET_PHOTO_LIMIT), "This workset cannot accept more photos.");
      const asset = await prepareWorksetImage(db, row, action.fileId, action.mediaType);
      const changed = await updateWorkset(db, row, { assets: [...row.assets, asset] });
      return Response.json(publicWorkset(changed, caller));
    }
    case "submit": {
      assertAllowed(staff && row.status === "editing" && row.assets.length, "Prepare at least one preview before submitting.");
      const changed = await commit({ status: "quality_check" }, "Submitted for quality check");
      await notifyWorkset(db, changed, "operator", "Workset ready for quality check", "qc");
      return Response.json(publicWorkset(changed, caller));
    }
    case "publish": {
      assertAllowed(admin && row.status === "quality_check" && row.assets.length, "Publish after quality check.");
      const changed = await commit({ status: "preview_ready" }, row.billing_mode === "invoice" ? "Ready to download" : "Preview ready");
      await notifyWorkset(db, changed, "photographer", row.billing_mode === "invoice" ? "Your finished edits are ready" : "Your Editheraphy preview is ready", "preview");
      return Response.json(publicWorkset(changed, caller));
    }
    case "return_qc": {
      assertAllowed(admin && row.status === "quality_check", "Only the operator can return a workset from quality check.");
      const changed = await commit({
        status: "editing", assets: [], revision: row.revision + 1,
        asset_versions: [...row.asset_versions, { revision: row.revision, published: false, assets: row.assets }],
      }, "Returned from quality check", redactContactDetails(action.text).text);
      await notifyWorkset(db, changed, "studio", "Editheraphy quality check requested changes", "qc-return");
      return Response.json(publicWorkset(changed, caller));
    }
    case "revise": {
      assertAllowed(!staff && row.status === "preview_ready" && row.payment_status === "unpaid" && row.customer_revisions === 0,
        "A revision is available once, before payment or invoicing.");
      await closeWorksetCheckout(row);
      const changed = await commit({
        status: "editing", assets: [], revision: row.revision + 1, customer_revisions: 1, checkout_key: null, stripe_session_id: null,
        asset_versions: [...row.asset_versions, { revision: row.revision, published: true, assets: row.assets }],
      }, "Revision requested", redactContactDetails(action.text).text);
      await notifyWorkset(db, changed, row.team_id ? "studio" : "operator", "Revision requested on an Editheraphy workset", "revision");
      return Response.json(publicWorkset(changed, caller));
    }
    case "checkout": {
      if (staff) throw new WorksetError(403, "Only the photographer can pay for this workset.");
      return Response.json(await startWorksetCheckout(db, row));
    }
    case "cancel": {
      assertAllowed((admin || !staff) && row.status === "received" && row.payment_status === "unpaid", "Only a workset that has not started can be cancelled.");
      return Response.json(publicWorkset(await commit({ status: "cancelled" }, "Workset cancelled"), caller));
    }
  }
}

export async function handleWorksets(request: Request, caller: Caller) {
  requireWorksetsEnabled();
  const db = createServiceClient();
  if (request.method === "GET") return readWorksets(request, db, caller);

  const url = new URL(request.url);
  const body = await jsonBody(request);
  if (url.searchParams.has("billing")) return handleBilling(db, caller, body);
  const id = url.searchParams.get("id");
  return id ? actOnWorkset(db, caller, id, body) : createWorkset(db, caller, body);
}
