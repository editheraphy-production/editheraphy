import "server-only";
import { acceptsSamples } from "@/lib/sample-choice";
import { createServiceClient } from "@/lib/supabase-server";
import type { StudioAvailability } from "@/lib/studio-availability";

export async function loadPublicStudios(db: ReturnType<typeof createServiceClient>, slug?: string) {
  let query = db.from("edi_partner_teams")
    .select("id, slug, display_name, logo_url, bio, specialties, availability, editor_logins:edi_partner_accounts(id)")
    .eq("public_listed", true).eq("status", "active").not("editor_logins.auth_user_id", "is", null);
  if (slug !== undefined) query = query.eq("slug", slug);
  const { data, error } = await query.order("display_name");
  if (error) throw error;
  return (data ?? []).map(({ editor_logins, availability, ...team }) => ({
    ...team, availability: availability as StudioAvailability, acceptsSamples: acceptsSamples({ slug: team.slug, availability, editor_logins }),
  }));
}

export async function publicStudios(slug?: string) {
  try {
    return await loadPublicStudios(createServiceClient(), slug);
  } catch {
    return [];
  }
}

export type PublicStudio = Awaited<ReturnType<typeof publicStudios>>[number];
