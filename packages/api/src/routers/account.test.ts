import { describe, expect, test } from "bun:test";
import { call } from "@orpc/server";

import { testDb } from "../invites/test-db";
import { accountRouter } from "./account";

describe("the admin overview", () => {
  test("answers the admin and nobody else", async () => {
    const { db, addUser } = testDb();
    const context = { db, userId: addUser(), inviteLinkKey: "k".repeat(32), clientIp: "local", limit: async () => 0 };
    await expect(call(accountRouter.overview, undefined, { context })).rejects.toThrow("Not found");
    await expect(call(accountRouter.overview, undefined, { context: { ...context, isAdmin: false } })).rejects.toThrow("Not found");
    expect((await call(accountRouter.overview, undefined, { context: { ...context, isAdmin: true } })).totals.users).toBe(1);
  });
});
