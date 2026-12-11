import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";

const signup = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  website: z.string().max(255).optional(),
});

export async function POST(request: Request) {
  const input = signup.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (input.data.website) return Response.json({ ok: true });

  try {
    const { error } = await createServiceClient().from("edi_ai_editor_waitlist")
      .upsert({ email: input.data.email }, { onConflict: "email", ignoreDuplicates: true });
    if (error) throw error;
    return Response.json({ ok: true });
  } catch {
    console.error("[ai-editor/waitlist] Unable to save signup");
    return Response.json({ error: "Could not save your signup. Please try again." }, { status: 503 });
  }
}
