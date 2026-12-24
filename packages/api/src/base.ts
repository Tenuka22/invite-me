import { ORPCError, os } from "@orpc/server";

import type { Context } from "./context";
import type { RuleName } from "./invites/rate-limit";

// Leaf module: routers import this at module scope, so nothing here may import
// a router — otherwise the bundled worker can initialize routers before `o`
// is set (circular import: server → routers → index → routers → …).
export const o = os.$context<Context>();

export const publicProcedure = o;

const requireUser = o.middleware(async ({ context, next }) => {
  if (!context.userId) throw new ORPCError("UNAUTHORIZED", { message: "Log in first" });
  return next({ context: { userId: context.userId } });
});

/** Counts this call against `rule`; answers 429 with the wait when it is over. */
export async function throttle(context: Context, rule: RuleName, key: string): Promise<void> {
  const retryAfter = await context.limit(rule, key);
  if (retryAfter === 0) return;
  throw new ORPCError("TOO_MANY_REQUESTS", {
    message: `Too many tries. Wait ${retryAfter} ${retryAfter === 1 ? "second" : "seconds"}, then try again.`,
    data: { retryAfter },
  });
}

/** Procedures that need a signed-in host. `context.userId` is non-null inside. */
export const protectedProcedure = o.use(requireUser);

const limited = (rule: RuleName) =>
  protectedProcedure.use(async ({ context, next }) => {
    await throttle(context, rule, context.userId);
    return next();
  });

/** A signed-in host changing something. */
export const hostWrite = limited("host");
export const mapsLookup = limited("maps");
