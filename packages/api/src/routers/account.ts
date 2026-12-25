import { ORPCError } from "@orpc/server";
import { z } from "zod";

import { hostWrite, protectedProcedure } from "../base";
import { ACCOUNT_TYPES, getAccount, setAccountType } from "../invites/account";
import { adminOverview, signOutEverywhere } from "../invites/admin";
import { guard } from "./errors";

/** Answers "not found" to anyone but the person who runs the site. */
const adminOnly = hostWrite.use(({ context, next }) => {
  if (context.isAdmin !== true) throw new ORPCError("NOT_FOUND", { message: "Not found" });
  return next();
});

/** Who you are to the app: planner, bride or groom, and whether you run the site. */
export const accountRouter = {
  get: protectedProcedure.handler(async ({ context }) => ({ ...(await getAccount(context.db, context.userId)), admin: context.isAdmin === true })),
  choose: hostWrite.input(z.object({ type: z.enum(ACCOUNT_TYPES) })).handler(({ context, input }) => guard(() => setAccountType(context.db, context.userId, input.type))),
  /** Everyone and every wedding. */
  overview: adminOnly.handler(({ context }) => adminOverview(context.db)),
  /** Puts right how somebody uses the app, for a host who chose wrong and can't change it. */
  setType: adminOnly.input(z.object({ userId: z.string().min(1), type: z.enum(ACCOUNT_TYPES) })).handler(({ context, input }) => guard(() => setAccountType(context.db, input.userId, input.type))),
  /** Ends somebody's sessions everywhere, for a lost phone or a shared computer. */
  signOutUser: adminOnly.input(z.object({ userId: z.string().min(1) })).handler(async ({ context, input }) => ({ ended: await signOutEverywhere(context.db, input.userId) })),
};
