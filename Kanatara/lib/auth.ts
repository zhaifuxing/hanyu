// lib/auth.ts
import redis from "./redis";

const parseCookies = (cookieHeader: string | undefined) => {
  const parsed: Record<string, string> = {};
  if (!cookieHeader) return parsed;

  cookieHeader.split(";").forEach((cookie) => {
    const [rawKey, ...rawValue] = cookie.trim().split("=");
    if (!rawKey) return;
    parsed[rawKey] = decodeURIComponent(rawValue.join("="));
  });

  return parsed;
};

export async function getUserIdFromSession(req: { headers?: { cookie?: string } }): Promise<number | null> {
  const cookies = parseCookies(req.headers?.cookie);
  const sessionId = cookies.session_id;
  if (!sessionId) return null;

  const userId = await redis.get(`session:${sessionId}`);
  if (!userId) return null;

  const numericUserId = Number.parseInt(userId, 10);
  return Number.isInteger(numericUserId) && numericUserId > 0 ? numericUserId : null;
}
