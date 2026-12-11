import { handleWorksets } from "@/lib/worksets/routes";
import { adminWorksetCaller, worksetErrorResponse } from "@/lib/worksets/server";

// /api/admin/* uses the existing operator-only authorization in proxy.ts.
async function run(request: Request) {
  try {
    return await handleWorksets(request, adminWorksetCaller);
  } catch (error) {
    return worksetErrorResponse(error);
  }
}

export { run as GET, run as POST };
