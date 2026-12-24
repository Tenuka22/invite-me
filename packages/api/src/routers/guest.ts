import { z } from "zod";

import type { Context } from "../context";
import { publicProcedure, throttle } from "../base";
import { openGuest, respondGuest, resolveGuest } from "../invites/store";
import { guard } from "./errors";

/** Link parts from `/i/<clientId>/<partyId>.<secret>`. */
const linkInput = z.object({
  clientId: z.string().min(1),
  partyId: z.string().min(1),
  secret: z.string().min(1),
});

const rsvpInput = linkInput.extend({
  status: z.enum(["yes", "maybe", "no"]),
  headCount: z.number().int().optional(),
});

/**
 * Limits by address and by link, so one family's retries can't lock out the others on the same Wi-Fi.
 * The link's secret is part of its key, so nobody without it can use up its allowance.
 */
async function guestLimit(context: Context, action: string, link: z.infer<typeof linkInput>): Promise<void> {
  await throttle(context, "guestIp", `${action}:${context.clientIp}`);
  await throttle(context, "guestLink", `${action}:${link.partyId}.${link.secret}`);
}

export const guestRouter = {
  resolve: publicProcedure.input(linkInput).handler(async ({ context, input }) => {
    await guestLimit(context, "resolve", input);
    return resolveGuest(context.db, context.inviteLinkKey, input.clientId, input.partyId, input.secret);
  }),
  recordOpen: publicProcedure.input(linkInput).handler(async ({ context, input }) => {
    await guestLimit(context, "open", input);
    return openGuest(context.db, context.inviteLinkKey, input.clientId, input.partyId, input.secret);
  }),
  rsvp: publicProcedure.input(rsvpInput).handler(async ({ context, input }) => {
    await guestLimit(context, "rsvp", input);
    return guard(() =>
      respondGuest(
        context.db,
        context.inviteLinkKey,
        input.clientId,
        input.partyId,
        input.secret,
        input.status,
        input.headCount,
      ),
    );
  }),
};
