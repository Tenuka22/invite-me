import { sql } from "drizzle-orm";

import type { Database } from "@invite-me/db";
import { rateLimits } from "@invite-me/db/schema/invites";

/**
 * Per-minute limits, sized for a whole family behind one address. Each has a Workers rate limiting
 * binding of the same numbers in `packages/infra/alchemy.run.ts`; keep the two in step.
 */
export const RULES = {
  /** Guest calls from one address: a venue's Wi-Fi or a mobile carrier can put many families behind it. */
  guestIp: { limit: 240, period: 60 },
  /** Guest calls on one link. */
  guestLink: { limit: 30, period: 60 },
  /** Writes by one signed-in host. */
  host: { limit: 120, period: 60 },
  /** Map link lookups by one host; each one fetches from Google. */
  maps: { limit: 20, period: 60 },
  /** Sign-in requests from one address. */
  auth: { limit: 30, period: 60 },
} as const;

export type RuleName = keyof typeof RULES;
/** The part of a Workers rate limiting binding that is used. */
export type RateBinding = { limit(options: { key: string }): Promise<{ success: boolean }> };
/** Counts one request. Answers 0 when it may go on, otherwise how many seconds to wait. */
export type Limiter = (rule: RuleName, key: string, now?: number) => Promise<number>;

const MAX_KEYS = 10_000;

/**
 * Two checks, neither of which writes to D1. The isolate's own fixed window turns away a flood without
 * any call; the binding, when there is one, counts across the isolates of a location.
 */
export function createLimiter(bindings: Partial<Record<RuleName, RateBinding>> = {}): Limiter {
  const windows = new Map<string, { count: number; start: number }>();
  return async (rule, key, now = Date.now()) => {
    const { limit, period } = RULES[rule];
    const id = `${rule}:${key}`;
    let window = windows.get(id);
    if (!window || now - window.start >= period * 1000) {
      // Forgetting everyone is rare and only ever lets a request through.
      if (windows.size >= MAX_KEYS) windows.clear();
      windows.set(id, (window = { count: 0, start: now }));
    }
    if (++window.count > limit) return Math.ceil((window.start + period * 1000 - now) / 1000);
    const binding = bindings[rule];
    if (binding && !(await binding.limit({ key })).success) return period;
    return 0;
  };
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Fixed-window counter in D1, for the rare limits that must hold everywhere (emailed codes). Returns false once `limit` requests have landed in the current window.
 * The window resets atomically inside the upsert, so concurrent requests cannot both reset it.
 */
export async function allowRequest(
  db: Database,
  bucket: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): Promise<boolean> {
  const key = await sha256Hex(bucket);
  const windowStart = now - windowMs;
  const [row] = await db
    .insert(rateLimits)
    .values({ bucket: key, count: 1, windowStart: now })
    .onConflictDoUpdate({
      target: rateLimits.bucket,
      set: {
        count: sql`CASE WHEN ${rateLimits.windowStart} <= ${windowStart} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        windowStart: sql`CASE WHEN ${rateLimits.windowStart} <= ${windowStart} THEN ${now} ELSE ${rateLimits.windowStart} END`,
      },
    })
    .returning({ count: rateLimits.count });
  if (!row) throw new Error("Rate limit write returned no row");
  return row.count <= limit;
}
