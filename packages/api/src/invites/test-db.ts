import { Database as SqliteDatabase } from "bun:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { Database } from "@invite-me/db";
import { drizzle } from "drizzle-orm/bun-sqlite";

const MIGRATIONS = join(import.meta.dir, "../../../db/src/migrations");

/** An empty database with the real migrations applied, for tests. */
export function testDb() {
  const sqlite = new SqliteDatabase(":memory:");
  for (const dir of readdirSync(MIGRATIONS).filter((d) => /^\d/.test(d)).sort()) sqlite.exec(readFileSync(join(MIGRATIONS, dir, "migration.sql"), "utf8"));
  // D1 runs a batch in one round trip; SQLite in memory runs the same statements one by one.
  const db = Object.assign(drizzle({ client: sqlite }), { batch: (queries: PromiseLike<unknown>[]) => Promise.all(queries) }) as unknown as Database;
  const addUser = (name = "Host", email?: string) => {
    const id = crypto.randomUUID();
    sqlite.run("INSERT INTO user (id, name, email) VALUES (?, ?, ?)", [id, name, email ?? `${id}@example.com`]);
    return id;
  };
  return { db, addUser };
}
