import { z } from "zod";

import { AGE_GROUPS, GENDERS, MAX_BULK } from "../invites/party";
import { createPartiesFor, createPartyFor, deleteParty, editParty, listParties, markPartyShared, setPartyRevoked } from "../invites/store";
import { accessInvitation, accessParty } from "../invites/partners";
import { protectedProcedure } from "../base";
import { guard } from "./errors";

const details = z.object({
  displayName: z.string().min(1),
  invitedAs: z.enum(["single", "couple", "group"]),
  ageGroup: z.enum(AGE_GROUPS).nullable().optional(),
  gender: z.enum(GENDERS).nullable().optional(),
  groupSize: z.number().int().optional(),
  seatLabel: z.string().nullable().optional(),
  rules: z.string().nullable().optional(),
});
const newParty = details.extend({ locale: z.enum(["en", "si"]) });
const inEvent = z.object({ eventId: z.string().min(1) });

const partyId = z.object({ id: z.string().min(1) });

export const partiesRouter = {
  list: protectedProcedure.input(inEvent).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessInvitation(context.db, context.userId, input.eventId);
      return listParties(context.db, context.inviteLinkKey, clientId, input.eventId);
    }),
  ),
  create: protectedProcedure.input(newParty.extend(inEvent.shape)).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessInvitation(context.db, context.userId, input.eventId);
      return createPartyFor(context.db, context.inviteLinkKey, clientId, input);
    }),
  ),
  createMany: protectedProcedure.input(inEvent.extend({ parties: z.array(newParty).min(1).max(MAX_BULK) })).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessInvitation(context.db, context.userId, input.eventId);
      return createPartiesFor(context.db, context.inviteLinkKey, clientId, input.eventId, input.parties);
    }),
  ),
  update: protectedProcedure.input(details.extend(partyId.shape)).handler(({ context, input: { id, ...input } }) =>
    guard(async () => {
      const { clientId } = await accessParty(context.db, context.userId, id);
      return editParty(context.db, context.inviteLinkKey, clientId, id, input);
    }),
  ),
  remove: protectedProcedure.input(partyId).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessParty(context.db, context.userId, input.id);
      await deleteParty(context.db, clientId, input.id);
    }),
  ),
  markShared: protectedProcedure.input(partyId).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessParty(context.db, context.userId, input.id);
      return markPartyShared(context.db, context.inviteLinkKey, clientId, input.id);
    }),
  ),
  revoke: protectedProcedure.input(partyId).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessParty(context.db, context.userId, input.id);
      return setPartyRevoked(context.db, context.inviteLinkKey, clientId, input.id, true);
    }),
  ),
  restore: protectedProcedure.input(partyId).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessParty(context.db, context.userId, input.id);
      return setPartyRevoked(context.db, context.inviteLinkKey, clientId, input.id, false);
    }),
  ),
};
