import { NextResponse } from "next/server";

/**
 * A fixed-window rate limiter kept in memory. Each pod counts on its own, so with N replicas a
 * caller gets up to N times the limit: a brake on abuse, not an exact quota.
 */
const windows = new Map<string, { count: number; resetAt: number }>();

/** The client's address: Cloudflare's header first, then the first proxy hop. */
export function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

/**
 * Counts this request against `limit` per `windowMs` for the caller's IP in `bucket`.
 * Returns a 429 response once the limit is passed, or null if the request may go ahead.
 */
export function rateLimit(request: Request, bucket: string, limit: number, windowMs: number): NextResponse | null {
  const now = Date.now();
  const key = `${bucket}:${clientIp(request)}`;
  const entry = windows.get(key);

  if (!entry || entry.resetAt <= now) {
    if (windows.size > 10_000) {
      for (const [k, v] of windows) if (v.resetAt <= now) windows.delete(k);
    }
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  entry.count += 1;
  if (entry.count <= limit) return null;

  const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
  return NextResponse.json(
    { success: false, error: "Too many requests, please try again later." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}
