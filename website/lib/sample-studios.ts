import "server-only";
import type { createServiceClient } from "@/lib/supabase-server";

export function sampleStudios(db: ReturnType<typeof createServiceClient>) {
  const query = db.from("edi_partner_teams")
    .select("id, slug, display_name, edi_partner_accounts!inner(id)")
    .eq("status", "active")
    .not("edi_partner_accounts.auth_user_id", "is", null);
  return query.neq("availability", "on_leave");
}
