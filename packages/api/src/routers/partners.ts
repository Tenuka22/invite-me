import { z } from "zod";

import { hostWrite, protectedProcedure, publicProcedure, throttle } from "../base";
import { acceptPartnerLink, chooseSide, createPartnerLink, listPeople, readPartnerLink, removePartner } from "../invites/partners";
import { guard } from "./errors";

const inEvent = z.object({ eventId: z.string().min(1) });
const link = inEvent.extend({ secret: z.string().min(1).max(100) });

/** The people who manage an invitation together. */
export const partnersRouter = {
  list: protectedProcedure.input(inEvent).handler(({ context, input }) => guard(() => listPeople(context.db, context.userId, input.eventId))),
  createLink: hostWrite
    .input(inEvent.extend({ place: z.union([z.literal(1), z.literal(2), z.literal("other")]).optional() }))
    .handler(({ context, input }) => guard(() => createPartnerLink(context.db, context.userId, input.eventId, input.place))),
  /** Open to anyone holding the link, so they can see what it offers before signing in. */
  readLink: publicProcedure.input(link).handler(async ({ context, input }) => {
    await throttle(context, "guestIp", `join:${context.clientIp}`);
    return guard(() => readPartnerLink(context.db, context.userId, input.eventId, input.secret));
  }),
  join: hostWrite.input(link).handler(({ context, input }) => guard(() => acceptPartnerLink(context.db, context.userId, input.eventId, input.secret))),
  /** Which of the couple the caller is. */
  chooseSide: hostWrite.input(inEvent.extend({ side: z.union([z.literal(1), z.literal(2)]) })).handler(({ context, input }) =>
    guard(() => chooseSide(context.db, context.userId, input.eventId, input.side)),
  ),
  remove: hostWrite.input(inEvent.extend({ userId: z.string().min(1) })).handler(({ context, input }) =>
    guard(() => removePartner(context.db, context.userId, input.eventId, input.userId)),
  ),
};
