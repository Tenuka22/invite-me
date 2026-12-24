import type { RouterClient } from "@orpc/server";

import { publicProcedure } from "../base";
import { popularDesigns } from "../invites/popular";
import { guestRouter } from "./guest";
import { invitationsRouter } from "./invitations";
import { meterRouter } from "./meter";
import { partiesRouter } from "./parties";
import { partnersRouter } from "./partners";

export { o, protectedProcedure, publicProcedure } from "../base";

export const appRouter = {
  invitations: invitationsRouter,
  meter: meterRouter,
  invite: guestRouter,
  parties: partiesRouter,
  partners: partnersRouter,
  /** The designs by popularity, for the public gallery. */
  popularDesigns: publicProcedure.handler(({ context }) => popularDesigns(context.db)),
  healthCheck: publicProcedure.handler(() => "OK"),
};
export type AppRouter = typeof appRouter;
export type AppRouterClient = RouterClient<typeof appRouter>;
