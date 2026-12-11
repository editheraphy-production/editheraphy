import type { SupabaseClient, User } from "@supabase/supabase-js";
import { deriveSessionToken, EDITOR_SESSION_COOKIE, hasEditorSession, safeEqual } from "./adminAuth";
import { isAdminGoogleUser, isGoogleAuthMode } from "./admin-auth";

export type StaffRole = "admin" | "reviewer";
export type StaffActor = { role: StaffRole; userId: string | null };

export function legacyStaff(readCookie: (name: string) => string | undefined): StaffActor | null {
  if (hasEditorSession(readCookie(EDITOR_SESSION_COOKIE))) return { role: "reviewer", userId: null };
  const password = process.env.ADMIN_PASSWORD;
  const cookie = readCookie("admin_session");
  if (!isGoogleAuthMode() && password && cookie && safeEqual(cookie, deriveSessionToken(password))) {
    return { role: "admin", userId: null };
  }
  return null;
}

export async function namedStaff(db: SupabaseClient, user: User | null): Promise<StaffActor | null> {
  if (!user?.email_confirmed_at) return null;
  if (isGoogleAuthMode() && isAdminGoogleUser(user)) return { role: "admin", userId: user.id };
  const { data } = await db.from("edi_staff_accounts").select("role").eq("user_id", user.id).maybeSingle();
  return data?.role === "admin" || data?.role === "reviewer" ? { role: data.role, userId: user.id } : null;
}

export function staffDestination(role: StaffRole) {
  return role === "admin" ? "/admin" : "/admin/applications";
}

export function reviewerPath(path: string) {
  return path === "/admin/applications" || path === "/admin/reviews" ||
    path === "/api/admin/reviews" || path === "/api/admin/studio-availability" || path === "/api/admin/logout" ||
    /^\/api\/admin\/applications\/[^/]+$/.test(path);
}
