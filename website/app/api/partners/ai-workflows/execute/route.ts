import { ExecuteWorkflowSchema } from "@/lib/ai-workflow-schemas";
import { buildIdempotencyKey, getImageEditProvider } from "@/lib/ai-workflow";
import {
  authErrorResponse,
  requirePartnerEditor,
} from "@/lib/partner-api-auth";

export const maxDuration = 60;
const MAX_ATTEMPTS = 3;

export async function POST(request: Request) {
  try {
    const auth = await requirePartnerEditor(request);
    const parsed = ExecuteWorkflowSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success)
      return Response.json({ error: parsed.error.flatten() }, { status: 400 });
    const { data: run } = await auth.db
      .from("edi_ai_workflow_runs")
      .select("*")
      .eq("id", parsed.data.workflowRunId)
      .eq("partner_team_id", auth.teamId)
      .in("status", ["queued", "processing"])
      .maybeSingle();
    if (!run)
      return Response.json(
        { error: "Queued workflow not found" },
        { status: 404 },
      );

    const concurrency = Number(process.env.AI_EDIT_TEAM_CONCURRENCY ?? 3);
    const { data: teamRuns } = await auth.db
      .from("edi_ai_workflow_runs")
      .select("id")
      .eq("partner_team_id", auth.teamId);
    const { count } = await auth.db
      .from("edi_ai_edit_jobs")
      .select("id", { count: "exact", head: true })
      .in(
        "workflow_run_id",
        (teamRuns ?? []).map((item) => item.id),
      )
      .eq("status", "processing");
    if ((count ?? 0) >= concurrency)
      return Response.json(
        { error: "Team concurrency limit reached" },
        { status: 429, headers: { "Retry-After": "10" } },
      );

    const { data: inputs } = await auth.db
      .from("edi_ai_workflow_inputs")
      .select("*")
      .eq("workflow_run_id", run.id);
    if (!inputs?.length)
      return Response.json(
        { error: "Import at least one input first" },
        { status: 409 },
      );
    const provider = getImageEditProvider(run.provider);
    const submitted = [];
    await auth.db
      .from("edi_ai_workflow_runs")
      .update({ status: "processing" })
      .eq("id", run.id);
    for (const input of inputs) {
      const key = buildIdempotencyKey({
        checksum: input.checksum_sha256,
        templateVersion: run.template_version,
        provider: run.provider,
        model: run.model,
        parameters: run.generation_parameters,
      });
      const { data: existing } = await auth.db
        .from("edi_ai_edit_jobs")
        .select("*")
        .eq("idempotency_key", key)
        .maybeSingle();
      if (existing?.status === "processing" && provider.poll) {
        const requestId = existing.bfl_request_id ?? existing.nvidia_request_id;
        if (!requestId) {
          submitted.push(existing);
          continue;
        }
        const result = await provider.poll(requestId);
        if (result.kind === "pending") {
          submitted.push(existing);
          continue;
        }
        const outputPath = `partners/${auth.teamId}/${run.id}/outputs/${existing.id}.jpg`;
        await auth.db.storage
          .from("ai-edits")
          .upload(outputPath, Buffer.from(result.imageBase64, "base64"), {
            contentType: "image/jpeg",
            upsert: false,
          });
        const { data: completed } = await auth.db
          .from("edi_ai_edit_jobs")
          .update({
            status: "ready",
            output_storage_path: outputPath,
            finished_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
          .select()
          .single();
        submitted.push(completed);
        continue;
      }
      if (
        existing &&
        (existing.status !== "pending" ||
          existing.attempt_count >= MAX_ATTEMPTS)
      ) {
        submitted.push(existing);
        continue;
      }
      let job = existing;
      if (!job) {
        const { data: created, error: createError } = await auth.db
          .from("edi_ai_edit_jobs")
          .insert({
            workflow_run_id: run.id,
            workflow_input_id: input.id,
            edit_type: "object_removal_exterior",
            status: "pending",
            prompt: run.compiled_prompt,
            input_storage_path: input.storage_path,
            provider: run.provider,
            triggered_by: "admin_manual",
            idempotency_key: key,
            template_version: run.template_version,
            model: run.model,
            generation_parameters: run.generation_parameters,
          })
          .select()
          .single();
        if (createError || !created)
          throw new Error("Could not create execution job");
        job = created;
      }
      try {
        const { data: file, error: downloadError } = await auth.db.storage
          .from("ai-edits")
          .download(input.storage_path);
        if (downloadError) throw downloadError;
        const attempt = job.attempt_count + 1;
        await auth.db
          .from("edi_ai_edit_jobs")
          .update({
            status: "processing",
            attempt_count: attempt,
            started_at: new Date().toISOString(),
            error: null,
          })
          .eq("id", job.id);
        const result = await Promise.race([
          provider.submit({
            prompt: run.compiled_prompt,
            imageBase64: Buffer.from(await file.arrayBuffer()).toString(
              "base64",
            ),
            mimeType: input.mime_type,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("Provider timeout")), 45_000),
          ),
        ]);
        if (result.kind === "async") {
          const requestField =
            run.provider === "bfl"
              ? { bfl_request_id: result.requestId }
              : { nvidia_request_id: result.requestId };
          const { data: updated } = await auth.db
            .from("edi_ai_edit_jobs")
            .update({ status: "processing", ...requestField })
            .eq("id", job.id)
            .select()
            .single();
          submitted.push(updated);
        } else {
          const outputPath = `partners/${auth.teamId}/${run.id}/outputs/${job.id}.jpg`;
          await auth.db.storage
            .from("ai-edits")
            .upload(outputPath, Buffer.from(result.imageBase64, "base64"), {
              contentType: "image/jpeg",
              upsert: false,
            });
          const { data: updated } = await auth.db
            .from("edi_ai_edit_jobs")
            .update({
              status: "ready",
              output_storage_path: outputPath,
              finished_at: new Date().toISOString(),
            })
            .eq("id", job.id)
            .select()
            .single();
          submitted.push(updated);
        }
      } catch (error) {
        const attempt = job.attempt_count + 1;
        await auth.db
          .from("edi_ai_edit_jobs")
          .update({
            status: attempt >= MAX_ATTEMPTS ? "failed" : "pending",
            attempt_count: attempt,
            next_attempt_at: new Date(
              Date.now() + 30_000 * 2 ** (attempt - 1),
            ).toISOString(),
            error:
              error instanceof Error
                ? error.message.slice(0, 500)
                : "Provider error",
          })
          .eq("id", job.id);
      }
    }
    const allReady =
      submitted.length > 0 && submitted.every((job) => job?.status === "ready");
    if (allReady) {
      await auth.db
        .from("edi_ai_workflow_runs")
        .update({ status: "quality_review" })
        .eq("id", run.id);
      await auth.db
        .from("edi_partner_ai_requests")
        .update({ status: "ready_for_review" })
        .eq("id", run.ai_request_id);
    }
    return Response.json({ data: submitted }, { status: allReady ? 200 : 202 });
  } catch (error) {
    return (
      authErrorResponse(error) ??
      Response.json(
        { error: error instanceof Error ? error.message : "Execution failed" },
        { status: 400 },
      )
    );
  }
}
