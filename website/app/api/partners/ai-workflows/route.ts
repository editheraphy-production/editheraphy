import { CreateExteriorRemovalWorkflowSchema } from "@/lib/ai-workflow-schemas";
import {
  compileExteriorRemovalPrompt,
  EXTERIOR_REMOVAL_TEMPLATE,
  getImageEditProvider,
} from "@/lib/ai-workflow";
import {
  authErrorResponse,
  requirePartnerEditor,
} from "@/lib/partner-api-auth";

export async function POST(request: Request) {
  try {
    const auth = await requirePartnerEditor(request);
    const parsed = CreateExteriorRemovalWorkflowSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success)
      return Response.json({ error: parsed.error.flatten() }, { status: 400 });
    const input = parsed.data;
    const { data: client } = await auth.db
      .from("edi_partner_clients")
      .select("id")
      .eq("id", input.partnerClientId)
      .eq("partner_team_id", auth.teamId)
      .maybeSingle();
    if (!client)
      return Response.json(
        { error: "Client does not belong to your team" },
        { status: 403 },
      );
    const prompt = compileExteriorRemovalPrompt({
      removalInstructions: input.removalInstructions,
      stylePreset: input.clientStyleProfile.preset,
      styleNotes: input.clientStyleProfile.notes,
    });
    const provider = getImageEditProvider(input.provider);
    const { data: aiRequest, error: requestError } = await auth.db
      .from("edi_partner_ai_requests")
      .insert({
        partner_team_id: auth.teamId,
        partner_client_id: input.partnerClientId,
        drive_link:
          input.source.kind === "google_drive" ? input.source.location : null,
        requested_edit_types: ["object_removal_exterior"],
        custom_instructions: input.removalInstructions,
        status: "analyzing",
        submitted_by: auth.userId,
      })
      .select("id")
      .single();
    if (requestError || !aiRequest)
      return Response.json(
        { error: "Unable to create AI request" },
        { status: 500 },
      );
    const { data: run, error } = await auth.db
      .from("edi_ai_workflow_runs")
      .insert({
        ai_request_id: aiRequest.id,
        partner_team_id: auth.teamId,
        service_type: "object_removal_exterior",
        source_kind: input.source.kind,
        source_location: input.source.location ?? null,
        removal_instructions: input.removalInstructions,
        client_style_profile: input.clientStyleProfile,
        delivery_format: input.deliveryFormat,
        template_version: EXTERIOR_REMOVAL_TEMPLATE.version,
        provider: input.provider,
        model: provider.model,
        generation_parameters: input.generationParameters,
        compiled_prompt: prompt,
        status: input.source.kind === "google_drive" ? "importing" : "intake",
      })
      .select()
      .single();
    if (error || !run) {
      await auth.db
        .from("edi_partner_ai_requests")
        .delete()
        .eq("id", aiRequest.id);
      return Response.json(
        { error: "Unable to create workflow" },
        { status: 500 },
      );
    }
    return Response.json(
      {
        data: run,
        selectedFileIds:
          input.source.kind === "google_drive"
            ? input.source.selectedFileIds
            : [],
      },
      { status: 201 },
    );
  } catch (error) {
    return (
      authErrorResponse(error) ??
      Response.json({ error: "Invalid request" }, { status: 400 })
    );
  }
}

export async function GET(request: Request) {
  try {
    const auth = await requirePartnerEditor(request);
    const { data, error } = await auth.db
      .from("edi_ai_workflow_runs")
      .select("*, edi_ai_workflow_inputs(*), edi_ai_edit_jobs(*)")
      .eq("partner_team_id", auth.teamId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error)
      return Response.json(
        { error: "Unable to load workflows" },
        { status: 500 },
      );
    return Response.json({ data });
  } catch (error) {
    return (
      authErrorResponse(error) ??
      Response.json({ error: "Invalid request" }, { status: 400 })
    );
  }
}
