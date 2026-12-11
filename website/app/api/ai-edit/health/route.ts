import { NextResponse } from "next/server";
import { getAiEditConfigStatus } from "@/lib/ai-edit-config";

// zod-api: exempt (GET, no request body — read-only ops probe)
// Lightweight ops probe — no secrets returned, only which pieces are wired.
export async function GET() {
  const status = getAiEditConfigStatus();

  return NextResponse.json(
    {
      ready: status.ready,
      mockMode: status.mockMode,
      bflConfigured: status.bflConfigured,
      demoSaltConfigured: status.demoSaltConfigured,
      supabaseServiceRoleConfigured: status.supabaseServiceRoleConfigured,
      issues: status.issues,
    },
    { status: status.ready ? 200 : 503 },
  );
}
