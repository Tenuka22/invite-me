import { Database as SqliteDatabase } from "bun:sqlite";
import { describe, expect, test } from "bun:test";

import type { Database } from "@invite-me/db";
import { drizzle } from "drizzle-orm/bun-sqlite";

import { RULES, allowRequest, createLimiter } from "./rate-limit";

function memoryDb() {
  const sqlite = new SqliteDatabase(":memory:");
  sqlite.run("CREATE TABLE rate_limits (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, window_start INTEGER NOT NULL)");
  return drizzle({ client: sqlite }) as unknown as Database;
}

describe("allowRequest", () => {
  test("allows up to the limit in one window, then denies", async () => {
    const db = memoryDb();
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await allowRequest(db, "resolve:1.2.3.4", 3, 60_000, 1_000));
    expect(results).toEqual([true, true, true, false]);
  });

  test("resets once the window has elapsed", async () => {
    const db = memoryDb();
    await allowRequest(db, "rsvp:ip", 1, 60_000, 0);
    expect(await allowRequest(db, "rsvp:ip", 1, 60_000, 30_000)).toBe(false);
    expect(await allowRequest(db, "rsvp:ip", 1, 60_000, 60_000)).toBe(true);
  });

  test("keeps buckets independent", async () => {
    const db = memoryDb();
    await allowRequest(db, "resolve:a", 1, 60_000, 0);
    expect(await allowRequest(db, "resolve:b", 1, 60_000, 0)).toBe(true);
  });
});

describe("createLimiter", () => {
  const { limit, period } = RULES.maps;
  const spend = async (limiter: ReturnType<typeof createLimiter>, times: number, now: number) => {
    let wait = 0;
    for (let i = 0; i < times; i++) wait = await limiter("maps", "host", now);
    return wait;
  };

  test("lets the request at the limit through and turns away the next with the time left", async () => {
    const limiter = createLimiter();
    expect(await spend(limiter, limit, 1_000)).toBe(0);
    expect(await limiter("maps", "host", 11_000)).toBe(period - 10);
    expect(await limiter("maps", "someone else", 11_000)).toBe(0);
  });

  test("starts again when the window has passed, and not a moment before", async () => {
    const limiter = createLimiter();
    await spend(limiter, limit + 1, 0);
    expect(await limiter("maps", "host", period * 1000 - 1)).toBe(1);
    expect(await limiter("maps", "host", period * 1000)).toBe(0);
  });

  test("asks the binding only while under its own count, and obeys it", async () => {
    let calls = 0;
    const limiter = createLimiter({ maps: { limit: async () => ({ success: ++calls < 2 }) } });
    expect(await limiter("maps", "host", 0)).toBe(0);
    expect(await limiter("maps", "host", 0)).toBe(period);
    await spend(limiter, limit, 0);
    expect(calls).toBe(limit);
  });
});
