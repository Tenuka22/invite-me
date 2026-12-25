import type { RouterClient } from "@orpc/server";

import { publicProcedure, throttle } from "../base";
import { type PopularDesigns, popularDesigns } from "../invites/popular";
import { accountRouter } from "./account";
import { guestRouter } from "./guest";
import { invitationsRouter } from "./invitations";
import { meterRouter } from "./meter";
import { partiesRouter } from "./parties";
import { partnersRouter } from "./partners";
import { tablesRouter } from "./tables";

export { o, protectedProcedure, publicProcedure } from "../base";

/** The ranking scans every invitation and barely moves, so each isolate counts at most once in ten minutes. */
const POPULAR_MS = 10 * 60_000;
let popular: { at: number; value: PopularDesigns } | undefined;

export const appRouter = {
  account: accountRouter,
  invitations: invitationsRouter,
  meter: meterRouter,
  invite: guestRouter,
  parties: partiesRouter,
  partners: partnersRouter,
  tables: tablesRouter,
  /** The designs by popularity, for the public gallery. */
  popularDesigns: publicProcedure.handler(async ({ context }) => {
    await throttle(context, "guestIp", `popular:${context.clientIp}`);
    if (!popular || Date.now() - popular.at >= POPULAR_MS) popular = { at: Date.now(), value: await popularDesigns(context.db) };
    return popular.value;
  }),
  healthCheck: publicProcedure.handler(() => "OK"),
};
export type AppRouter = typeof appRouter;
export type AppRouterClient = RouterClient<typeof appRouter>;
