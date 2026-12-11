import { handleWorksets } from "@/lib/worksets/routes";
import { requireWorksetsEnabled, worksetCaller, worksetErrorResponse } from "@/lib/worksets/server";

async function run(request: Request) {
  try {
    requireWorksetsEnabled();
    return await handleWorksets(request, await worksetCaller());
  } catch (error) {
    return worksetErrorResponse(error);
  }
}

export { run as GET, run as POST };
