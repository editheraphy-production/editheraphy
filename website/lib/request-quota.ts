import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import type { SupabaseClient } from "@supabase/supabase-js";

const DAY_MS = 24 * 60 * 60 * 1000;

export function resolveClientIp(request: Request): string | null {
  const header = process.env.VERCEL
    ? request.headers.get("x-vercel-forwarded-for")
    : request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for");
  const ip = header?.split(",")[0]?.trim();
  return ip && isIP(ip) ? ip : null;
}

export function hashClientIp(ip: string, salt: string): string {
  return createHmac("sha256", salt).update(ip).digest("hex");
}

export function parsePositiveIntEnv(value: string | undefined, fallback: number): number {
  const limit = Number(value);
  return Number.isSafeInteger(limit) && limit > 0 ? limit : fallback;
}

export async function countRollingWindow(
  db: SupabaseClient,
  table: string,
  column?: string,
  value?: string,
): Promise<number> {
  const cutoff = new Date(Date.now() - DAY_MS).toISOString();
  let query = db.from(table).select("*", { count: "exact", head: true }).gte("created_at", cutoff);
  if (column && value !== undefined) query = query.eq(column, value);
  const { count, error } = await query;
  if (error || count === null) throw error ?? new Error("Could not read quota count");
  return count;
}

export async function checkRollingQuota(
  db: SupabaseClient,
  table: string,
  ipHash: string,
  limits: { perIpLimit: number; globalLimit: number },
) {
  const [ip, global] = await Promise.all([
    countRollingWindow(db, table, "client_ip_hash", ipHash),
    countRollingWindow(db, table),
  ]);
  return { overIp: ip >= limits.perIpLimit, overGlobal: global >= limits.globalLimit };
}
