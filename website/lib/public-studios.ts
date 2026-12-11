import "server-only";
import { createServiceClient } from "@/lib/supabase-server";
import type { StudioAvailability } from "@/lib/studio-availability";

export async function publicStudios(slug?: string) {
  try {
    let query = createServiceClient().from("edi_partner_teams")
      .select("id, slug, display_name, bio, specialties, availability, editor_logins:edi_partner_accounts(id)")
      .eq("public_listed", true).eq("status", "active").not("editor_logins.auth_user_id", "is", null);
    if (slug) query = query.eq("slug", slug);
    const { data, error } = await query.order("display_name").limit(slug ? 1 : 100);
    if (error) throw error;
    return (data ?? []).map(({ editor_logins, availability, ...team }) => ({
      ...team, availability: availability as StudioAvailability, acceptsSamples: availability === "available" && editor_logins.length > 0,
    }));
  } catch {
    return [];
  }
}

export type PublicStudio = Awaited<ReturnType<typeof publicStudios>>[number];
