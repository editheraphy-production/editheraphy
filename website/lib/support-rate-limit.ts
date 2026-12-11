const chatHits = new Map<string, { count: number; resetAt: number }>();

const CHAT_LIMIT = 20;
const CHAT_WINDOW_MS = 60 * 60 * 1000;

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

function isOverLimit(
  store: Map<string, { count: number; resetAt: number }>,
  key: string,
  limit: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }

  if (entry.count >= limit) return true;

  entry.count += 1;
  store.set(key, entry);
  return false;
}

export function isOverSupportChatRateLimit(request: Request): boolean {
  const ip = getClientIp(request);
  return isOverLimit(chatHits, `chat:${ip}`, CHAT_LIMIT, CHAT_WINDOW_MS);
}
