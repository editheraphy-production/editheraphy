import "server-only";
import { getSessionUser, createServiceClient } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";

// Resolves the caller of a portal API route from the Supabase session cookie.
// Role comes from resolveAccountContext (the same ladder /signin uses), never
// from anything the client sends, so a photographer can't claim to be a team.

export type PortalCaller =
  | {
      kind: "editor";
      userId: string;
      email: string | null;
      teamId: string;
      db: ReturnType<typeof createServiceClient>;
    }
  | {
      kind: "photographer";
      userId: string;
      email: string | null;
      clientId: string;
      teamId: string | null;
      db: ReturnType<typeof createServiceClient>;
    };

export class PortalAuthError extends Error {
  constructor(readonly status: 401 | 403) {
    super(status === 401 ? "Sign in required" : "Not allowed");
  }
}

export async function requirePortalCaller(
  allowed: Array<PortalCaller["kind"]>,
): Promise<PortalCaller> {
  const user = await getSessionUser();
  if (!user) throw new PortalAuthError(401);

  const ctx = await resolveAccountContext(user);
  const db = createServiceClient();

  if (
    ctx.role === "editor" &&
    ctx.partnerTeamId &&
    allowed.includes("editor")
  ) {
    return {
      kind: "editor",
      userId: user.id,
      email: user.email ?? null,
      teamId: ctx.partnerTeamId,
      db,
    };
  }
  if (
    ctx.role === "photographer" &&
    ctx.partnerClientId &&
    allowed.includes("photographer")
  ) {
    return {
      kind: "photographer",
      userId: user.id,
      email: user.email ?? null,
      clientId: ctx.partnerClientId,
      teamId: ctx.partnerTeamId,
      db,
    };
  }
  throw new PortalAuthError(403);
}

export function portalErrorResponse(err: unknown): Response {
  if (err instanceof PortalAuthError) {
    return Response.json({ error: err.message }, { status: err.status });
  }
  console.error("[portal]", err);
  return Response.json({ error: "Server error" }, { status: 500 });
}

export async function teamEditorEmails(
  db: ReturnType<typeof createServiceClient>,
  teamId: string,
): Promise<string[]> {
  const { data } = await db
    .from("edi_partner_accounts")
    .select("email")
    .eq("partner_team_id", teamId);
  return (data ?? []).map((a) => a.email as string).filter(Boolean);
}
