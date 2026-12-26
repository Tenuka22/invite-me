import { beforeEach, describe, expect, test } from "bun:test";

import type { Database } from "@invite-me/db";

import { accountType, createForAccount, getAccount, setAccountType } from "./account";
import { acceptPartnerLink, createPartnerLink, listPeople, readPartnerLink } from "./partners";
import { plannerWin } from "./tag-game";
import { testDb } from "./test-db";

const secretOf = (path: string) => path.slice(path.indexOf(".") + 1);

let db: Database;
let addUser: (name?: string) => string;
beforeEach(() => {
  ({ db, addUser } = testDb());
});

const make = (user: string, as?: 1 | 2) => createForAccount(db, user, "beira-dusk", {}, as);

describe("someone celebrating their own", () => {
  test("has one wedding, in the role they took for it", async () => {
    const groom = addUser("Sameera");
    await expect(make(groom)).rejects.toThrow("how you'll use");
    await setAccountType(db, groom, "personal");
    const { id } = await make(groom, 2);
    expect((await listPeople(db, groom, id))[0]?.side).toBe(2);
    expect(await getAccount(db, groom)).toEqual({ type: "personal", canCreate: true, canWed: false });
    await expect(make(groom)).rejects.toThrow("one wedding");
  });
});

describe("the places on a wedding", () => {
  test("are the bride, the groom and those who help them", async () => {
    const [owner, second, groom, other, extra] = ["Binuri", "Nethmi", "Sameera", "Kasun", "Extra"].map((name) => addUser(name)) as [string, string, string, string, string];
    await setAccountType(db, owner, "personal");
    const { id } = await make(owner, 1);
    const join = async (user: string, side: 1 | 2 | "other") => acceptPartnerLink(db, user, id, secretOf((await createPartnerLink(db, owner, id, side)).path));
    await join(second, "other");
    await join(groom, 2);
    await join(other, "other");
    expect((await listPeople(db, owner, id)).map((p) => [p.name, p.place]).sort()).toEqual([["Binuri", 1], ["Kasun", "other"], ["Nethmi", "other"], ["Sameera", 2]]);
    expect(await accountType(db, second)).toBe("planner");
    await expect(createPartnerLink(db, owner, id, 1)).rejects.toThrow("bride's place is taken");
    await expect(createPartnerLink(db, owner, id, 2)).rejects.toThrow("groom's place is taken");
    expect(await readPartnerLink(db, null, id, "guess")).toEqual({ state: "closed" });
    expect(await accountType(db, extra)).toBeNull();
  });
});

describe("a planner", () => {
  test("has many weddings, and can't stop being a planner while holding them", async () => {
    const planner = addUser("Planner");
    await setAccountType(db, planner, "planner");
    await make(planner);
    await make(planner);
    await expect(setAccountType(db, planner, "personal")).rejects.toThrow("stays a planner");
  });

  test("asks the bride and groom at the same time, and each arrives as themselves", async () => {
    const [planner, bride, groom] = [addUser("Planner"), addUser("Binuri"), addUser("Sameera")];
    await setAccountType(db, planner, "planner");
    const { id } = await make(planner);
    const forBride = secretOf((await createPartnerLink(db, planner, id, 1)).path);
    const forGroom = secretOf((await createPartnerLink(db, planner, id, 2)).path);
    expect(await readPartnerLink(db, groom, id, forGroom)).toMatchObject({ state: "open", place: 2 });
    await acceptPartnerLink(db, groom, id, forGroom);
    await acceptPartnerLink(db, bride, id, forBride);
    // Both may join within one millisecond, so their order between themselves is not fixed.
    const [owner, ...partners] = (await listPeople(db, planner, id)).map((p) => [p.name, p.role, p.side]);
    expect(owner).toEqual(["Planner", "owner", null]);
    expect(partners.sort()).toEqual([["Binuri", "partner", 1], ["Sameera", "partner", 2]]);
    expect([await accountType(db, bride), await accountType(db, groom)]).toEqual(["personal", "personal"]);
    expect((await getAccount(db, bride)).canWed).toBe(false);
  });

  test("wins the game of tag until the bride or groom adds a guest", async () => {
    const [planner, bride] = [addUser("Nadee"), addUser("Binuri")];
    await setAccountType(db, planner, "planner");
    const { id } = await make(planner);
    await acceptPartnerLink(db, bride, id, secretOf((await createPartnerLink(db, planner, id, 1)).path));
    const people = await listPeople(db, planner, id);
    expect(plannerWin(people, [])).toBeNull();
    expect(plannerWin(people, [{ invitedBy: null, revoked: false }])).toBe("Nadee");
    expect(plannerWin(people, [{ invitedBy: planner, revoked: false }])).toBe("Nadee");
    expect(plannerWin(people, [{ invitedBy: planner, revoked: false }, { invitedBy: bride, revoked: false }])).toBeNull();
    expect(plannerWin(people, [{ invitedBy: planner, revoked: false }, { invitedBy: bride, revoked: true }])).toBe("Nadee");
  });
});
