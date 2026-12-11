import "server-only";
import { createServiceClient } from "@/lib/supabase-server";
import { PARTNER_EDITOR_ROLE } from "@/lib/partners-portal";

export async function requirePartnerEditor(request: Request) {
  const value = request.headers.get("authorization");
  if (!value?.startsWith("Bearer ")) throw new Error("UNAUTHENTICATED");
  const db = createServiceClient();
  const { data, error } = await db.auth.getUser(value.slice(7));
  const user = data.user;
  const teamId = user?.app_metadata?.partner_team_id;
  if (
    error ||
    !user ||
    user.app_metadata?.role !== PARTNER_EDITOR_ROLE ||
    typeof teamId !== "string"
  ) {
    throw new Error("FORBIDDEN");
  }
  return { db, userId: user.id, teamId };
}

export function authErrorResponse(error: unknown): Response | null {
  if (!(error instanceof Error)) return null;
  if (error.message === "UNAUTHENTICATED")
    return Response.json({ error: "Authentication required" }, { status: 401 });
  if (error.message === "FORBIDDEN")
    return Response.json(
      { error: "Partner editor access required" },
      { status: 403 },
    );
  return null;
}
