import { ORPCError } from "@orpc/server";

import { InviteError } from "../invites/party";
import { VillageFull } from "../invites/village";

/** Maps domain errors to oRPC errors; anything else propagates as a 500. */
export async function guard<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    // The browser needs to know which side is full, to offer it more seats.
    if (error instanceof VillageFull) throw new ORPCError("VILLAGE_FULL", { status: 409, message: error.message, data: error.village });
    if (error instanceof InviteError) {
      const code = error.code === "NOT_FOUND" || error.code === "CONFLICT" ? error.code : error.code === "NOT_ALLOWED" ? "FORBIDDEN" : "BAD_REQUEST";
      throw new ORPCError(code, { message: error.message });
    }
    throw error;
  }
}
