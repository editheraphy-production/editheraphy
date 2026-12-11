import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase-server";

// Admin-only (gated by proxy.ts on /api/admin/*). Lists partner teams with the
// count of provisioned editor accounts, for the admin provisioning UI.
export async function GET() {
  const db = createServiceClient();

  const { data: teams, error } = await db
    .from("edi_partner_teams")
    .select("id, slug, display_name, status, created_at")
    .order("display_name", { ascending: true });

  if (error) {
    return NextResponse.json(
      { data: null, error: error.message },
      { status: 500 },
    );
  }

  const { data: accounts } = await db
    .from("edi_partner_accounts")
    .select("id, partner_team_id, email, display_name, role, created_at")
    .order("created_at", { ascending: true });

  return NextResponse.json({
    data: { teams: teams ?? [], accounts: accounts ?? [] },
    error: null,
  });
}
