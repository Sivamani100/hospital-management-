import { createHash } from "node:crypto";

interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();
let lastPrune = Date.now();

function hashKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex").slice(0, 24);
}

function pruneStale(now: number, maxAgeMs: number) {
  if (now - lastPrune < 60_000) return;
  lastPrune = now;
  for (const [k, b] of buckets.entries()) {
    const kept = b.hits.filter((t) => now - t < maxAgeMs);
    if (kept.length === 0) buckets.delete(k);
    else b.hits = kept;
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Sliding-window rate limiter with SHA-256 hashed keys (never stores/logs PII).
 * Works per-process on Vercel immediately; pair with private.check_rate_limit()
 * from Migration 0009 for multi-region distributed enforcement.
 */
export function checkRateLimit(
  namespace: string,
  identifier: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  pruneStale(now, Math.max(windowMs, 15 * 60_000));

  const key = `${namespace}:${hashKey(identifier.toLowerCase().trim())}`;
  const bucket = buckets.get(key) ?? { hits: [] };
  const valid = bucket.hits.filter((t) => now - t < windowMs);

  if (valid.length >= limit) {
    const oldest = valid[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    buckets.set(key, { hits: valid });
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  valid.push(now);
  buckets.set(key, { hits: valid });
  return {
    allowed: true,
    remaining: Math.max(0, limit - valid.length),
    retryAfterSeconds: 0,
  };
}
