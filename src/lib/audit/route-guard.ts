import { createHash } from "node:crypto";
import type { AuditResult } from "../validation/audit-result";

export type RouteGuard = {
  allow: (clientId: string) => boolean;
  getCached: (input: unknown) => AuditResult | undefined;
  setCached: (input: unknown, result: AuditResult) => void;
};

export type RouteGuardOptions = {
  maxRequests?: number;
  windowMs?: number;
  cacheTtlMs?: number;
  cacheMaxEntries?: number;
  now?: () => number;
};

export const RATE_LIMIT_MAX = 5;
export const RATE_LIMIT_WINDOW_MS = 60_000;
export const CACHE_TTL_MS = 10 * 60_000;
export const CACHE_MAX_ENTRIES = 200;
const MAX_RATE_BUCKETS = 500;

type RateBucket = {
  count: number;
  expiresAt: number;
};

type CacheEntry = {
  result: AuditResult;
  expiresAt: number;
};

function hashInput(input: unknown): string {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

export function getClientId(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

export function createRouteGuard(options: RouteGuardOptions = {}): RouteGuard {
  const maxRequests = options.maxRequests ?? RATE_LIMIT_MAX;
  const windowMs = options.windowMs ?? RATE_LIMIT_WINDOW_MS;
  const cacheTtlMs = options.cacheTtlMs ?? CACHE_TTL_MS;
  const cacheMaxEntries = options.cacheMaxEntries ?? CACHE_MAX_ENTRIES;
  const now = options.now ?? Date.now;

  const buckets = new Map<string, RateBucket>();
  const cache = new Map<string, CacheEntry>();

  function pruneBuckets(current: number): void {
    for (const [key, bucket] of buckets) {
      if (bucket.expiresAt <= current) buckets.delete(key);
    }
    while (buckets.size > MAX_RATE_BUCKETS) {
      const oldest = buckets.keys().next().value;
      if (oldest === undefined) break;
      buckets.delete(oldest);
    }
  }

  function pruneCache(current: number): void {
    for (const [key, entry] of cache) {
      if (entry.expiresAt <= current) cache.delete(key);
    }
    while (cache.size >= cacheMaxEntries) {
      const oldest = cache.keys().next().value;
      if (oldest === undefined) break;
      cache.delete(oldest);
    }
  }

  return {
    allow(clientId: string): boolean {
      const current = now();
      const bucket = buckets.get(clientId);
      if (!bucket || bucket.expiresAt <= current) {
        pruneBuckets(current);
        buckets.set(clientId, { count: 1, expiresAt: current + windowMs });
        return true;
      }
      if (bucket.count >= maxRequests) return false;
      bucket.count += 1;
      return true;
    },

    getCached(input: unknown): AuditResult | undefined {
      const key = hashInput(input);
      const entry = cache.get(key);
      if (!entry) return undefined;
      if (entry.expiresAt <= now()) {
        cache.delete(key);
        return undefined;
      }
      cache.delete(key);
      cache.set(key, entry);
      return entry.result;
    },

    setCached(input: unknown, result: AuditResult): void {
      const current = now();
      pruneCache(current);
      cache.set(hashInput(input), { result, expiresAt: current + cacheTtlMs });
    },
  };
}
