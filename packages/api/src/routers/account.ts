import { ORPCError } from "@orpc/server";
import { z } from "zod";

import { hostWrite, protectedProcedure } from "../base";
import { ACCOUNT_TYPES, getAccount, setAccountType } from "../invites/account";
import { adminOverview } from "../invites/admin";
import { guard } from "./errors";

/** Who you are to the app: planner, bride or groom, and whether you run the site. */
export const accountRouter = {
  get: protectedProcedure.handler(async ({ context }) => ({ ...(await getAccount(context.db, context.userId)), admin: context.isAdmin === true })),
  choose: hostWrite.input(z.object({ type: z.enum(ACCOUNT_TYPES) })).handler(({ context, input }) => guard(() => setAccountType(context.db, context.userId, input.type))),
  /** Everyone and every wedding. Answers "not found" to anyone but the admin. */
  overview: protectedProcedure.handler(({ context }) => {
    if (context.isAdmin !== true) throw new ORPCError("NOT_FOUND", { message: "Not found" });
    return adminOverview(context.db);
  }),
};
