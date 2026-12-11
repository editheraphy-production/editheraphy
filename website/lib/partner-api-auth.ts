import "server-only";
import { createServiceClient } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";

export async function requirePartnerEditor(request: Request) {
  const value = request.headers.get("authorization");
  if (!value?.startsWith("Bearer ")) throw new Error("UNAUTHENTICATED");
  const db = createServiceClient();
  const { data, error } = await db.auth.getUser(value.slice(7));
  const user = data.user;
  if (error || !user) throw new Error("UNAUTHENTICATED");
  const account = await resolveAccountContext(user);
  if (account.role !== "editor" || !account.partnerTeamId) throw new Error("FORBIDDEN");
  return { db, userId: user.id, teamId: account.partnerTeamId };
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
