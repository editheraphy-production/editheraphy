import { createHmac, timingSafeEqual } from "node:crypto";

const APP_SALT = "editheraphy-admin-v1";

export function deriveSessionToken(password: string): string {
  return createHmac("sha256", password).update(APP_SALT).digest("hex");
}

export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
