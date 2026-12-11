import "server-only";
import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { legacyStaff, namedStaff } from "@/lib/admin-access";

export async function getAdminActor() {
  const jar = await cookies();
  const legacy = legacyStaff((name) => jar.get(name)?.value);
  if (legacy) return legacy;

  const db = await createServerSupabaseClient();
  const { data } = await db.auth.getUser();
  return namedStaff(db, data.user);
}
