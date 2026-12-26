import { z } from "zod";

import { hostWrite, protectedProcedure } from "../base";
import { hallSchema } from "../invites/hall";
import { accessInvitation } from "../invites/partners";
import { getHall, saveHall, seatParties } from "../invites/tables";
import { guard } from "./errors";

const inEvent = z.object({ eventId: z.string().min(1) });

export const tablesRouter = {
  hall: protectedProcedure.input(inEvent).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessInvitation(context.db, context.userId, input.eventId);
      return getHall(context.db, clientId, input.eventId);
    }),
  ),
  save: hostWrite
    .input(inEvent.extend(hallSchema.shape))
    .handler(({ context, input: { eventId, ...hall } }) =>
      guard(async () => {
        const { clientId } = await accessInvitation(context.db, context.userId, eventId);
        return saveHall(context.db, clientId, eventId, hall);
      }),
    ),
  seat: hostWrite.input(inEvent.extend({ partyIds: z.array(z.string().min(1)).min(1).max(500), label: z.string().min(1).nullable() })).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessInvitation(context.db, context.userId, input.eventId);
      await seatParties(context.db, clientId, input.eventId, input.partyIds, input.label);
    }),
  ),
};
