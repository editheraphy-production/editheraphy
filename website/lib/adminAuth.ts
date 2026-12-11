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

export const EDITOR_SESSION_COOKIE = "editor_admin_session";
export const EDITOR_SESSION_SECONDS = 8 * 60 * 60;

export function editorAdminPassword(): string | undefined {
  const password = process.env.EDITOR_ADMIN_PASSWORD;
  return password && password.length >= 16 && password !== process.env.ADMIN_PASSWORD
    ? password
    : undefined;
}

export function createEditorSession(password: string): string {
  const expires = Math.floor(Date.now() / 1000) + EDITOR_SESSION_SECONDS;
  return `${expires}.${signEditorSession(password, String(expires))}`;
}

function signEditorSession(password: string, expires: string): string {
  return createHmac("sha256", password)
    .update(`editheraphy-editor-admin-v1:${expires}`)
    .digest("hex");
}

export function hasEditorSession(cookie: string | undefined): boolean {
  const password = editorAdminPassword();
  if (!password || !cookie) return false;
  const [expires, signature, extra] = cookie.split(".");
  return extra === undefined && /^\d{10}$/.test(expires) &&
    Number(expires) > Math.floor(Date.now() / 1000) &&
    typeof signature === "string" &&
    safeEqual(signature, signEditorSession(password, expires));
}
