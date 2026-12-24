import type { Context as ApiContext } from "@invite-me/api/context";
import type { Context as HonoContext } from "hono";

import { ENV } from "./env.server";
import { createAuth, getDb, limit } from "./services";

export type CreateContextOptions = {
  context: HonoContext;
};

export async function createContext({ context }: CreateContextOptions): Promise<ApiContext> {
  const db = getDb();
  // Guests and signed-out visitors carry no session cookie: skip the lookup (cookie decode, possible D1 read).
  const session = context.req.header("cookie")?.includes("session_token")
    ? await (await createAuth()).api.getSession({ headers: context.req.raw.headers })
    : null;
  return {
    db,
    limit,
    userId: session?.user.id ?? null,
    inviteLinkKey: ENV.INVITE_LINK_KEY,
    clientIp: context.req.header("cf-connecting-ip") ?? "local",
  };
}
