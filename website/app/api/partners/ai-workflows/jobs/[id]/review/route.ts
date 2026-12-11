import {
  ReviewWorkflowJobSchema,
  WorkflowJobIdSchema,
} from "@/lib/ai-workflow-schemas";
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
    const body = ReviewWorkflowJobSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!id.success || !body.success)
      return Response.json(
        { error: "Invalid review payload" },
        { status: 400 },
      );
    const { data: job } = await auth.db
      .from("edi_ai_edit_jobs")
      .select(
        "id, workflow_run_id, edi_ai_workflow_runs!inner(partner_team_id)",
      )
      .eq("id", id.data.id)
      .eq("edi_ai_workflow_runs.partner_team_id", auth.teamId)
      .eq("status", "ready")
      .maybeSingle();
    if (!job)
      return Response.json(
        { error: "Reviewable job not found" },
        { status: 404 },
      );
    const now = new Date().toISOString();
    const nextStatus =
      body.data.verdict === "retry_requested"
        ? "pending"
        : body.data.verdict === "manual_edit_required"
          ? "discarded"
          : "ready";
    const { data, error } = await auth.db
      .from("edi_ai_edit_jobs")
      .update({
        editor_verdict: body.data.verdict,
        failure_tags: body.data.failureTags,
        review_notes: body.data.notes ?? null,
        reviewed_by: auth.userId,
        reviewed_at: now,
        status: nextStatus,
        next_attempt_at:
          body.data.verdict === "retry_requested" ? now : undefined,
      })
      .eq("id", job.id)
      .select()
      .single();
    if (error)
      return Response.json(
        { error: "Unable to save verdict" },
        { status: 500 },
      );
    await auth.db
      .from("edi_ai_workflow_runs")
      .update({
        status:
          body.data.verdict === "approved"
            ? "approved"
            : body.data.verdict === "retry_requested"
              ? "queued"
              : "manual_edit_required",
        approving_editor: body.data.verdict === "approved" ? auth.userId : null,
        approved_at: body.data.verdict === "approved" ? now : null,
      })
      .eq("id", job.workflow_run_id);
    return Response.json({ data });
  } catch (error) {
    return (
      authErrorResponse(error) ??
      Response.json({ error: "Review failed" }, { status: 400 })
    );
  }
}
