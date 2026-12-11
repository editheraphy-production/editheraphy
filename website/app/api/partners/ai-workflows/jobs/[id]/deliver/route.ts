import { WorkflowJobIdSchema } from "@/lib/ai-workflow-schemas";
import {
  authErrorResponse,
  requirePartnerEditor,
} from "@/lib/partner-api-auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requirePartnerEditor(request);
    const id = WorkflowJobIdSchema.safeParse(await context.params);
    if (!id.success)
      return Response.json({ error: "Invalid job id" }, { status: 400 });
    const { data: job } = await auth.db
      .from("edi_ai_edit_jobs")
      .select(
        "id, output_storage_path, workflow_run_id, editor_verdict, edi_ai_workflow_runs!inner(partner_team_id, approved_at)",
      )
      .eq("id", id.data.id)
      .eq("edi_ai_workflow_runs.partner_team_id", auth.teamId)
      .eq("editor_verdict", "approved")
      .maybeSingle();
    if (!job?.output_storage_path)
      return Response.json(
        { error: "Only approved outputs can be delivered" },
        { status: 409 },
      );
    const fileName =
      job.output_storage_path.split("/").at(-1) ?? `${job.id}.jpg`;
    const deliveryPath = `partners/${auth.teamId}/${job.workflow_run_id}/${fileName}`;
    const { error: copyError } = await auth.db.storage
      .from("ai-edits")
      .copy(job.output_storage_path, deliveryPath, {
        destinationBucket: "ai-edits-delivered",
      });
    if (copyError)
      return Response.json(
        { error: "Delivery promotion failed" },
        { status: 500 },
      );
    const now = new Date().toISOString();
    await auth.db
      .from("edi_ai_edit_jobs")
      .update({ status: "accepted", delivery_storage_path: deliveryPath })
      .eq("id", job.id);
    await auth.db
      .from("edi_ai_workflow_runs")
      .update({ status: "delivered", delivered_at: now })
      .eq("id", job.workflow_run_id);
    const { data } = auth.db.storage
      .from("ai-edits-delivered")
      .getPublicUrl(deliveryPath);
    return Response.json({
      data: { deliveryUrl: data.publicUrl, deliveredAt: now },
    });
  } catch (error) {
    return (
      authErrorResponse(error) ??
      Response.json({ error: "Delivery failed" }, { status: 400 })
    );
  }
}
