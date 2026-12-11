import { handleWorksets } from "@/lib/worksets/routes";
import { getAdminActor } from "@/lib/admin-session";
import { worksetErrorResponse } from "@/lib/worksets/server";

// /api/admin/* uses the existing operator-only authorization in proxy.ts.
async function run(request: Request) {
  try {
    const actor = await getAdminActor();
    if (actor?.role !== "admin") return Response.json({ error: "Operator access required." }, { status: 403 });
    return await handleWorksets(request, { kind: "admin", userId: actor.userId ?? "", teamId: null, email: null });
  } catch (error) {
    return worksetErrorResponse(error);
  }
}

export { run as GET, run as POST };
