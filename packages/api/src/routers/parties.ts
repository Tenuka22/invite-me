import { z } from "zod";

import { AGE_GROUPS, GENDERS, MAX_BULK, MAX_GROUP_SEATS, MEMBER_AGES, partyDetails, RELATIONS } from "../invites/party";
import { assertRoom, raiseLimit } from "../invites/village";
import { createPartiesFor, createPartyFor, deleteParty, editParty, getParty, listParties, markPartyShared, recordReply, setPartyRevoked } from "../invites/store";
import { accessInvitation, accessParty } from "../invites/partners";
import { hostWrite, protectedProcedure } from "../base";
import { guard } from "./errors";

const details = z.object({
  displayName: z.string().min(1),
  invitedAs: z.enum(["single", "couple", "group"]),
  ageGroup: z.enum(AGE_GROUPS).nullable().optional(),
  gender: z.enum(GENDERS).nullable().optional(),
  groupSize: z.number().int().optional(),
  seatLabel: z.string().nullable().optional(),
  rules: z.string().nullable().optional(),
  /** Whose guest: 1 for the card's first name, 2 for the second. Left out, a new guest is on the side of whoever adds them. */
  side: z.union([z.literal(1), z.literal(2)]).nullable().optional(),
  relation: z.enum(RELATIONS).nullable().optional(),
  married: z.boolean().optional(),
  members: z
    .array(z.object({ name: z.string().nullable(), age: z.enum(MEMBER_AGES).nullable(), gender: z.enum(GENDERS).nullable() }))
    .max(MAX_GROUP_SEATS)
    .optional(),
  offline: z.boolean().optional(),
});
const locale = z.enum(["en", "si"]);
const newParty = details.extend({ locale });
const inEvent = z.object({ eventId: z.string().min(1) });

const partyId = z.object({ id: z.string().min(1) });

export const partiesRouter = {
  list: protectedProcedure.input(inEvent).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessInvitation(context.db, context.userId, input.eventId);
      return listParties(context.db, context.inviteLinkKey, clientId, input.eventId);
    }),
  ),
  create: hostWrite.input(newParty.extend(inEvent.shape)).handler(({ context, input }) =>
    guard(async () => {
      const { clientId, side } = await accessInvitation(context.db, context.userId, input.eventId);
      const guest = { side, ...input, invitedBy: context.userId };
      await assertRoom(context.db, input.eventId, [{ side: guest.side, seats: partyDetails(guest).seats }]);
      return createPartyFor(context.db, context.inviteLinkKey, clientId, guest);
    }),
  ),
  createMany: hostWrite.input(inEvent.extend({ parties: z.array(newParty).min(1).max(MAX_BULK) })).handler(({ context, input }) =>
    guard(async () => {
      const { clientId, side } = await accessInvitation(context.db, context.userId, input.eventId);
      const guests = input.parties.map((party) => ({ side, ...party, invitedBy: context.userId }));
      await assertRoom(context.db, input.eventId, guests.map((guest) => ({ side: guest.side, seats: partyDetails(guest).seats })));
      return createPartiesFor(context.db, context.inviteLinkKey, clientId, input.eventId, guests);
    }),
  ),
  update: hostWrite.input(details.extend({ ...partyId.shape, locale: locale.optional() })).handler(({ context, input: { id, ...input } }) =>
    guard(async () => {
      const { clientId } = await accessParty(context.db, context.userId, id);
      const current = await getParty(context.db, clientId, id);
      if (current.eventId) await assertRoom(context.db, current.eventId, [{ side: input.side === undefined ? current.side : input.side, seats: partyDetails(input).seats }], id);
      return editParty(context.db, context.inviteLinkKey, clientId, id, input);
    }),
  ),
  /** 50 more seats, after the host has said yes to feeding a village. */
  raiseLimit: hostWrite.input(inEvent.extend({ side: z.union([z.literal(1), z.literal(2)]).nullable() })).handler(({ context, input }) =>
    guard(async () => {
      await accessInvitation(context.db, context.userId, input.eventId);
      await raiseLimit(context.db, input.eventId, input.side);
    }),
  ),
  /** An answer the host took in person or by phone. `pending` clears it. */
  recordReply: hostWrite
    .input(partyId.extend({ status: z.enum(["yes", "maybe", "no", "pending"]), headCount: z.number().int().optional() }))
    .handler(({ context, input }) =>
      guard(async () => {
        const { clientId } = await accessParty(context.db, context.userId, input.id);
        return recordReply(context.db, context.inviteLinkKey, clientId, input.id, input.status, input.headCount);
      }),
    ),
  remove: hostWrite.input(partyId).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessParty(context.db, context.userId, input.id);
      await deleteParty(context.db, clientId, input.id);
    }),
  ),
  markShared: hostWrite.input(partyId).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessParty(context.db, context.userId, input.id);
      return markPartyShared(context.db, context.inviteLinkKey, clientId, input.id);
    }),
  ),
  revoke: hostWrite.input(partyId).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessParty(context.db, context.userId, input.id);
      return setPartyRevoked(context.db, context.inviteLinkKey, clientId, input.id, true);
    }),
  ),
  restore: hostWrite.input(partyId).handler(({ context, input }) =>
    guard(async () => {
      const { clientId } = await accessParty(context.db, context.userId, input.id);
      const current = await getParty(context.db, clientId, input.id);
      if (current.eventId) await assertRoom(context.db, current.eventId, [current], input.id);
      return setPartyRevoked(context.db, context.inviteLinkKey, clientId, input.id, false);
    }),
  ),
};
