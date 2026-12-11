// Simple in-memory sliding-window rate limiter, keyed by identifier (e.g. IP).
// Suitable for a single-instance deployment; swap for a shared store (Redis) if scaled out.

interface Bucket {
  attempts: number[];
}

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;

export function checkRateLimit(key: string): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { attempts: [] };
  bucket.attempts = bucket.attempts.filter((t) => now - t < WINDOW_MS);

  if (bucket.attempts.length >= MAX_ATTEMPTS) {
    const oldest = bucket.attempts[0];
    buckets.set(key, bucket);
    return { allowed: false, retryAfterMs: WINDOW_MS - (now - oldest) };
  }

  bucket.attempts.push(now);
  buckets.set(key, bucket);
  return { allowed: true, retryAfterMs: 0 };
}

export function clearRateLimit(key: string): void {
  buckets.delete(key);
}
