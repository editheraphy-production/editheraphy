import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminActor } from "@/lib/admin-session";
import { availabilitySchema } from "@/lib/studio-availability";
import { createServiceClient } from "@/lib/supabase-server";

const input = z.object({ teamId: z.uuid(), availability: availabilitySchema });

export async function POST(request: Request) {
  const actor = await getAdminActor();
  if (!actor) return Response.json({ error: "Sign in to Editors Admin." }, { status: 401 });
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Choose a studio and availability status." }, { status: 400 });

  const { data, error } = await createServiceClient().rpc("edi_staff_set_studio_availability", {
    p_team: parsed.data.teamId, p_value: parsed.data.availability, p_actor: actor.userId, p_role: actor.role,
  });
  if (error) return Response.json({ error: "Could not save availability." }, { status: 503 });
  if (!data) return Response.json({ error: "Active studio not found." }, { status: 404 });
  revalidatePath("/editors");
  revalidatePath("/editors/[slug]", "page");
  return Response.json({ ok: true });
}
