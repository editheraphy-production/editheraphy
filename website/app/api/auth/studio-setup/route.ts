import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient, createServiceClient } from "@/lib/supabase-server";
import { editorSetupHash } from "@/lib/editor-setup";

const setup = z.object({ code: z.string().regex(/^\d{4}$/), password: z.string().min(8).max(72) });

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email || !user.email_confirmed_at) return Response.json({ error: "Verify your studio email first." }, { status: 401 });
  const input = setup.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Enter a four-digit passcode and a password of at least eight characters." }, { status: 400 });

  try {
    const { data, error } = await createServiceClient().rpc("edi_consume_editor_setup", {
      p_email: user.email, p_user: user.id, p_hash: editorSetupHash(input.data.code),
    });
    if (error) throw error;
    if (!data) return Response.json({ error: "That setup passcode was rejected. Check it or ask your reviewer to issue a new one." }, { status: 403 });
    revalidatePath("/editors");
    revalidatePath("/editors/[slug]", "page");
    const updated = await supabase.auth.updateUser({ password: input.data.password });
    if (updated.error) {
      return Response.json({ error: "Your studio is active. Use Reset an existing password to finish setting your password." }, { status: 409 });
    }
    await supabase.auth.signOut({ scope: "local" });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Could not finish studio setup. Please try again." }, { status: 503 });
  }
}
