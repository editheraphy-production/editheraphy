import { NextResponse } from "next/server";
import { requirePortalCaller, portalErrorResponse } from "@/lib/portal-session";
import { TEAM_SAFE_SAMPLE_COLUMNS, type TeamSafeSample } from "@/lib/samples";

// zod-api: exempt GET-only list; no request body. Caller identity and team come from the session.

// Samples Editheraphy assigned to the caller's studio. Selects ONLY
// TEAM_SAFE_SAMPLE_COLUMNS — photographer identity never leaves the server.
export async function GET() {
  try {
    const caller = await requirePortalCaller(["editor"]);
    if (caller.kind !== "editor") throw new Error("unreachable");

    const { data, error } = await caller.db
      .from("edi_sample_requests")
      .select(TEAM_SAFE_SAMPLE_COLUMNS)
      .eq("assigned_team_id", caller.teamId)
      .in("status", [
        "assigned",
        "team_delivered",
        "sent_to_client",
        "changes_requested",
        "approved",
      ])
      .order("assigned_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);

    return NextResponse.json({ samples: (data ?? []) as TeamSafeSample[] });
  } catch (err) {
    return portalErrorResponse(err);
  }
}
