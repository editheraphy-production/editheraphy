import { z } from "zod";
import { WorkflowJobIdSchema } from "@/lib/ai-workflow-schemas";
import {
  authErrorResponse,
  requirePartnerEditor,
} from "@/lib/partner-api-auth";

const QuerySchema = z.object({ kind: z.enum(["before", "after"]) });

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requirePartnerEditor(request);
    const id = WorkflowJobIdSchema.safeParse(await context.params);
    const query = QuerySchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!id.success || !query.success)
      return Response.json({ error: "Invalid asset request" }, { status: 400 });
    const { data: job } = await auth.db
      .from("edi_ai_edit_jobs")
      .select(
        "input_storage_path, output_storage_path, edi_ai_workflow_runs!inner(partner_team_id)",
      )
      .eq("id", id.data.id)
      .eq("edi_ai_workflow_runs.partner_team_id", auth.teamId)
      .maybeSingle();
    const path =
      query.data.kind === "before"
        ? job?.input_storage_path
        : job?.output_storage_path;
    if (!path)
      return Response.json({ error: "Asset not available" }, { status: 404 });
    const { data, error } = await auth.db.storage
      .from("ai-edits")
      .createSignedUrl(path, 300);
    if (error)
      return Response.json({ error: "Unable to sign asset" }, { status: 500 });
    return Response.json({ data: { url: data.signedUrl } });
  } catch (error) {
    return (
      authErrorResponse(error) ??
      Response.json({ error: "Asset request failed" }, { status: 400 })
    );
  }
}
