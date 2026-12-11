import { randomUUID } from "crypto";
import { ImportDriveFilesSchema } from "@/lib/ai-workflow-schemas";
import { sha256 } from "@/lib/ai-workflow";
import { downloadExplicitDriveFile } from "@/lib/google-drive-import";
import {
  authErrorResponse,
  requirePartnerEditor,
} from "@/lib/partner-api-auth";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const auth = await requirePartnerEditor(request);
    const parsed = ImportDriveFilesSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success)
      return Response.json({ error: parsed.error.flatten() }, { status: 400 });
    const { data: run } = await auth.db
      .from("edi_ai_workflow_runs")
      .select("id")
      .eq("id", parsed.data.workflowRunId)
      .eq("partner_team_id", auth.teamId)
      .eq("source_kind", "google_drive")
      .maybeSingle();
    if (!run)
      return Response.json({ error: "Workflow not found" }, { status: 404 });
    const imported = [];
    for (const fileId of parsed.data.fileIds) {
      const { metadata, bytes } = await downloadExplicitDriveFile(fileId);
      const checksum = sha256(bytes);
      const extension =
        metadata.mimeType.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
      const storagePath = `partners/${auth.teamId}/${run.id}/inputs/${randomUUID()}.${extension}`;
      const { error: uploadError } = await auth.db.storage
        .from("ai-edits")
        .upload(storagePath, bytes, {
          contentType: metadata.mimeType,
          upsert: false,
        });
      if (uploadError) throw new Error("Private storage import failed");
      const { data, error } = await auth.db
        .from("edi_ai_workflow_inputs")
        .insert({
          workflow_run_id: run.id,
          source_file_id: metadata.id,
          source_file_name: metadata.name,
          checksum_sha256: checksum,
          mime_type: metadata.mimeType,
          width: metadata.imageMediaMetadata.width,
          height: metadata.imageMediaMetadata.height,
          byte_size: bytes.byteLength,
          storage_path: storagePath,
        })
        .select()
        .single();
      if (error) {
        await auth.db.storage.from("ai-edits").remove([storagePath]);
        throw new Error("Import metadata could not be recorded");
      }
      imported.push(data);
    }
    await auth.db
      .from("edi_ai_workflow_runs")
      .update({ status: "queued" })
      .eq("id", run.id);
    return Response.json({ data: imported }, { status: 201 });
  } catch (error) {
    return (
      authErrorResponse(error) ??
      Response.json(
        { error: error instanceof Error ? error.message : "Import failed" },
        { status: 400 },
      )
    );
  }
}
