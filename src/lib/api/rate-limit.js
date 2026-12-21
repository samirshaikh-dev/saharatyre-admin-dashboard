import { jsonError } from "@/lib/api/response";

const buckets = new Map();
const MAX_BUCKETS = 5000;

function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "unknown";
}

function pruneIfNeeded(now) {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

/**
 * Lightweight sliding-window rate limiter keyed by bucketName + client IP.
 * Returns a 429 NextResponse when exceeded, or null when allowed.
 */
export function checkRateLimit(request, { bucket, limit, windowMs = 60_000 }) {
  const now = Date.now();
  pruneIfNeeded(now);

  const ip = getClientIp(request);
  const key = `${bucket}:${ip}`;
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  if (current.count >= limit) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((current.resetAt - now) / 1000),
    );
    return jsonError("Too many requests. Please try again shortly.", 429, {
      code: "RATE_LIMIT_EXCEEDED",
      headers: {
        "Retry-After": String(retryAfterSec),
      },
    });
  }

  current.count += 1;
  return null;
}
