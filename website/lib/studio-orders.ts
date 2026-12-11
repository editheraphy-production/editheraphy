import "server-only";
import type { createServiceClient } from "@/lib/supabase-server";
import { getSessionUser } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";
import { SERVICE_LABELS } from "@/lib/pricing";
import type { ServiceType } from "@/types";

type Db = ReturnType<typeof createServiceClient>;

// Studio order routing. A matched photographer's orders go to their studio so
// the same editors keep their look consistent. Studios see orders through the
// fixed column list below — no price, no client name/email — plus the client's
// code name.

export const TEAM_SAFE_ORDER_COLUMNS =
  "id, created_at, status, file_link, special_notes, rush_delivery, evening_window, paid_at, delivered_at, partner_client_id, team_delivery_link, team_notes, team_delivered_at, edi_order_items(service_type, quantity)" as const;

export const STUDIO_VISIBLE_ORDER_STATUSES = [
  "paid",
  "in_progress",
  "quality_check",
  "delivered",
] as const;

export function orderRef(id: string): string {
  return `EDI-${id.slice(0, 8).toUpperCase()}`;
}

export function itemsSummary(
  items: { service_type: string; quantity: number }[] | null | undefined,
): string {
  return (items ?? [])
    .map(
      (i) =>
        `${i.quantity} × ${SERVICE_LABELS[i.service_type as ServiceType] ?? i.service_type}`,
    )
    .join(", ");
}

// Which studio should edit this order? The signed-in matched photographer
// wins; otherwise a matched client record with the same email (guest checkout).
export async function resolveOrderStudio(
  db: Db,
  clientEmail: string,
): Promise<{ teamId: string; clientId: string } | null> {
  const user = await getSessionUser();
  if (user) {
    const ctx = await resolveAccountContext(user);
    if (
      ctx.role === "photographer" &&
      ctx.partnerClientId &&
      ctx.partnerTeamId
    ) {
      return { teamId: ctx.partnerTeamId, clientId: ctx.partnerClientId };
    }
  }

  const { data } = await db
    .from("edi_partner_clients")
    .select("id, partner_team_id")
    .ilike("contact_email", clientEmail.trim().replace(/[%_\\]/g, "\\$&"))
    .not("partner_team_id", "is", null)
    .limit(1)
    .maybeSingle();
  return data?.partner_team_id
    ? { teamId: data.partner_team_id as string, clientId: data.id as string }
    : null;
}
