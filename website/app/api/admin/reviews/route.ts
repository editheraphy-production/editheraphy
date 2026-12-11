import { z } from "zod";
import { getAdminActor } from "@/lib/admin-session";
import { createServiceClient } from "@/lib/supabase-server";
import { WORKSET_PREVIEW_BUCKET } from "@/lib/worksets/contracts";
import { worksetErrorResponse, worksetsEnabled } from "@/lib/worksets/server";

export async function GET(request: Request) {
  const actor = await getAdminActor();
  if (!actor) return new Response(null, { status: 403 });
  const params = new URL(request.url).searchParams;
  const input = z.object({ id: z.uuid(), asset: z.uuid(), version: z.coerce.number().int().min(0) })
    .safeParse(Object.fromEntries(params));
  if (!worksetsEnabled() || !input.success) return new Response(null, { status: 404 });

  try {
    const db = createServiceClient();
    const { data, error } = await db.from("edi_worksets").select("assets")
      .eq("id", input.data.id).eq("version", input.data.version)
      .eq("status", "quality_check").not("team_id", "is", null).maybeSingle();
    if (error) throw error;
    const asset = (data?.assets as { id: string; preview: string }[] | undefined)
      ?.find(({ id }) => id === input.data.asset);
    if (!asset) return new Response(null, { status: 404 });
    const signed = await db.storage.from(WORKSET_PREVIEW_BUCKET).createSignedUrl(asset.preview, 120);
    if (signed.error) throw signed.error;
    return new Response(null, { status: 302, headers: {
      Location: signed.data.signedUrl, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer",
    } });
  } catch (error) {
    return worksetErrorResponse(error);
  }
}
