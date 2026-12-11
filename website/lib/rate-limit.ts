import { createHash } from "crypto";
import { createServiceClient } from "@/lib/supabase-server";
import {
  hashClientIp as hashIpWithSalt,
  checkRollingQuota,
  parsePositiveIntEnv,
} from "@/lib/request-quota";

// Server-only — never import in client components.
// Rate limiting / quota enforcement for the public, anonymous "try the AI
// editor" homepage demo (app/api/demo-edit/route.ts). No auth, no session —
// the only signal available is the visitor's IP, which we hash (never store
// raw) before persisting on demo_edit_jobs.client_ip_hash.

const DEFAULT_PER_IP_DAILY_LIMIT = 2;
const DEFAULT_GLOBAL_DAILY_LIMIT = 200;

/**
 * Returns true when visitor IP hashing can run. Prefers an explicit
 * DEMO_IP_SALT; otherwise derives a stable salt from SUPABASE_SERVICE_ROLE_KEY
 * so production only needs one fewer secret when the service role is already set.
 */
export function isDemoIpSaltConfigured(): boolean {
  return Boolean(resolveDemoIpSalt());
}

function resolveDemoIpSalt(): string | null {
  const explicit = process.env.DEMO_IP_SALT?.trim();
  if (explicit) {
    return explicit;
  }

  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceRole) {
    return createHash("sha256")
      .update(`editheraphy-demo-ip:${serviceRole}`)
      .digest("hex");
  }

  return null;
}

/**
 * Hashes a client IP for storage/lookup. Salted with a server-only secret so
 * the hash can't be brute-forced back to an IP from the DB alone. Throws if
 * the salt isn't configured rather than silently hashing with an
 * empty/predictable salt — defense in depth, this guards visitor PII.
 */
export function hashClientIp(ip: string): string {
  const salt = resolveDemoIpSalt();
  if (!salt) {
    throw new Error("DEMO_IP_SALT is not configured");
  }
  return hashIpWithSalt(ip, salt);
}

export type DemoQuotaScope = "ip" | "global";

export class DemoQuotaExceededError extends Error {
  readonly scope: DemoQuotaScope;

  constructor(scope: DemoQuotaScope) {
    super(`Demo edit quota exceeded (${scope})`);
    this.name = "DemoQuotaExceededError";
    this.scope = scope;
  }
}

/**
 * Throws DemoQuotaExceededError if the calling visitor (by IP hash) or the
 * service as a whole has hit its rolling 24h demo-edit cap. The global cap
 * is a hard circuit-breaker on total spend independent of per-IP abuse —
 * intentionally checked even when the per-IP count is fine.
 */
export async function assertDemoQuota(ipHash: string): Promise<void> {
  const perIpLimit = parsePositiveIntEnv(
    process.env.DEMO_EDIT_DAILY_LIMIT,
    DEFAULT_PER_IP_DAILY_LIMIT,
  );
  const globalLimit = parsePositiveIntEnv(
    process.env.DEMO_EDIT_GLOBAL_DAILY_LIMIT,
    DEFAULT_GLOBAL_DAILY_LIMIT,
  );

  const db = createServiceClient();
  const { overIp, overGlobal } = await checkRollingQuota(
    db,
    "edi_demo_edit_jobs",
    ipHash,
    { perIpLimit, globalLimit },
  );

  if (overGlobal) {
    throw new DemoQuotaExceededError("global");
  }
  if (overIp) {
    throw new DemoQuotaExceededError("ip");
  }
}
