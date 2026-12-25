import { describe, expect, test } from "bun:test";
import { session } from "@invite-me/db/schema/auth";
import { call } from "@orpc/server";

import { testDb } from "../invites/test-db";
import { accountRouter } from "./account";

describe("the admin overview", () => {
  test("answers the admin and nobody else", async () => {
    const { db, addUser } = testDb();
    const context = { db, userId: addUser(), inviteLinkKey: "k".repeat(32), clientIp: "local", limit: async () => 0 };
    await expect(call(accountRouter.overview, undefined, { context })).rejects.toThrow("Not found");
    await expect(call(accountRouter.overview, undefined, { context: { ...context, isAdmin: false } })).rejects.toThrow("Not found");
    expect((await call(accountRouter.overview, undefined, { context: { ...context, isAdmin: true } })).users.length).toBe(1);
  });

  test("only the admin can change someone's type or end their sessions", async () => {
    const { db, addUser } = testDb();
    const admin = addUser("Admin");
    const userId = addUser("Host");
    const context = { db, userId: admin, inviteLinkKey: "k".repeat(32), clientIp: "local", limit: async () => 0 };
    const later = new Date(Date.now() + 60_000);
    for (const [id, owner] of [["a", userId], ["b", userId], ["c", admin]] as const) await db.insert(session).values({ id, token: id, userId: owner, expiresAt: later });

    await expect(call(accountRouter.setType, { userId, type: "planner" }, { context })).rejects.toThrow("Not found");
    await expect(call(accountRouter.signOutUser, { userId }, { context })).rejects.toThrow("Not found");
    expect((await db.select().from(session)).length).toBe(3);

    const asAdmin = { context: { ...context, isAdmin: true } };
    await call(accountRouter.setType, { userId, type: "planner" }, asAdmin);
    expect((await call(accountRouter.overview, undefined, asAdmin)).users.find((u) => u.id === userId)?.type).toBe("planner");
    expect(await call(accountRouter.signOutUser, { userId }, asAdmin)).toEqual({ ended: 2 });
    expect((await db.select().from(session)).map((s) => s.id)).toEqual(["c"]);
  });
});
