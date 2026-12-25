import { z } from "zod";

import { hostWrite, protectedProcedure } from "../base";
import { accessInvitation } from "../invites/partners";
import { MAX_TABLES, tableSchema } from "../invites/seating";
import { listTables, saveTables, seatParties } from "../invites/tables";
import { guard } from "./errors";

const inEvent = z.object({ eventId: z.string().min(1) });

export const tablesRouter = {
  list: protectedProcedure.input(inEvent).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessInvitation(context.db, context.userId, input.eventId);
      return listTables(context.db, clientId, input.eventId);
    }),
  ),
  save: hostWrite.input(inEvent.extend({ tables: z.array(tableSchema).max(MAX_TABLES) })).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessInvitation(context.db, context.userId, input.eventId);
      return saveTables(context.db, clientId, input.eventId, input.tables);
    }),
  ),
  seat: hostWrite.input(inEvent.extend({ partyIds: z.array(z.string().min(1)).min(1).max(500), label: z.string().min(1).nullable() })).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessInvitation(context.db, context.userId, input.eventId);
      await seatParties(context.db, clientId, input.eventId, input.partyIds, input.label);
    }),
  ),
};
