import { ORPCError } from "@orpc/server";
import { z } from "zod";

import { PRESETS, cardSchema, cardFields, defaultCard } from "../invites/card";
import { isGoogleMapsUrl, resolveMapsUrl } from "../invites/maps";
import { createForAccount } from "../invites/account";
import { accessInvitation, ownInvitation } from "../invites/partners";
import {
  deleteInvitation,
  getInvitation,
  listInvitations,
  saveInvitation,
} from "../invites/store";
import { hostWrite, mapsLookup, protectedProcedure } from "../base";
import { guard } from "./errors";

const invitationId = z.object({ id: z.string().min(1) });

export const invitationsRouter = {
  /** The designs a host can start from, with sample content for thumbnails. */
  templates: protectedProcedure.handler(() => PRESETS.map((preset) => ({ preset, card: defaultCard(preset) }))),
  list: protectedProcedure.handler(({ context }) =>
    guard(() => listInvitations(context.db, context.userId)),
  ),
  get: protectedProcedure.input(invitationId).handler(({ context, input }) =>
    guard(async () => getInvitation(context.db, await accessInvitation(context.db, context.userId, input.id), input.id)),
  ),
  create: hostWrite.input(cardFields.pick({ preset: true, look: true }).extend({ as: z.union([z.literal(1), z.literal(2)]).optional() })).handler(({ context, input }) =>
    guard(async () => createForAccount(context.db, context.userId, input.preset, input.look, input.as)),
  ),
  save: hostWrite.input(invitationId.extend({ card: cardSchema, rev: z.number().int().optional() })).handler(({ context, input }) =>
    guard(async () =>
      saveInvitation(context.db, await accessInvitation(context.db, context.userId, input.id), input.id, input.card, input.rev),
    ),
  ),
  remove: hostWrite.input(invitationId).handler(({ context, input }) =>
    guard(async () => deleteInvitation(context.db, (await ownInvitation(context.db, context.userId, input.id)).clientId, input.id)),
  ),
  /** Reads venue coordinates from a pasted Google Maps link, following short links server-side. */
  resolveMaps: mapsLookup.input(z.object({ url: z.string().max(500) })).handler(async ({ input }) => {
    if (!isGoogleMapsUrl(input.url)) {
      throw new ORPCError("BAD_REQUEST", { message: "Paste a link from Google Maps (Share, then Copy link)." });
    }
    const geo = await resolveMapsUrl(input.url);
    if (!geo) {
      throw new ORPCError("BAD_REQUEST", {
        message: "That link has no location in it. In Google Maps, open the place, tap Share, then Copy link.",
      });
    }
    return geo;
  }),
};
