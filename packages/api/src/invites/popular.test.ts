import { Database as SqliteDatabase } from "bun:sqlite";
import { describe, expect, test } from "bun:test";

import type { Database } from "@invite-me/db";
import { drizzle } from "drizzle-orm/bun-sqlite";

import { PRESETS } from "./card";
import { popularDesigns } from "./popular";

function dbWith(...presets: string[]) {
  const sqlite = new SqliteDatabase(":memory:");
  sqlite.run("CREATE TABLE event (id INTEGER PRIMARY KEY, preset TEXT NOT NULL)");
  for (const preset of presets) sqlite.run("INSERT INTO event (preset) VALUES (?)", [preset]);
  return drizzle({ client: sqlite }) as unknown as Database;
}

describe("popularDesigns", () => {
  test("puts the most used design first and still lists every design", async () => {
    const { order, top } = await popularDesigns(dbWith("sanni-tiles", "beira-dusk", "sanni-tiles"));
    expect(order.slice(0, 2)).toEqual(["sanni-tiles", "beira-dusk"]);
    expect(order.toSorted()).toEqual([...PRESETS].sort());
    expect(top).toBe("sanni-tiles");
  });

  test("names no leader on a tie or with no invitations", async () => {
    expect((await popularDesigns(dbWith("sanni-tiles", "beira-dusk"))).top).toBeNull();
    expect(await popularDesigns(dbWith())).toEqual({ order: [...PRESETS], top: null });
  });

  test("ignores designs that no longer exist", async () => {
    const { order, top } = await popularDesigns(dbWith("retired", "retired", "beira-dusk"));
    expect(order).toHaveLength(PRESETS.length);
    expect(top).toBe("beira-dusk");
  });
});
