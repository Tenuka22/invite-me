import { createAuth as createConfiguredAuth } from "@invite-me/auth";
import { type Limiter, createLimiter } from "@invite-me/api/invites/rate-limit";
import { type Database, createDb } from "@invite-me/db";

import { ENV } from "./env.server";

// The bindings and secrets never change inside one isolate, so the database handle and the auth
// instance are built once and reused. Building better-auth on every request was pure overhead.
let db: Database | undefined;
let auth: ReturnType<typeof createConfiguredAuth> | undefined;

let limiter: Limiter | undefined;

export const limit: Limiter = (rule, key, now) =>
  (limiter ??= createLimiter({
    guestIp: ENV.RL_GUEST_IP,
    guestLink: ENV.RL_GUEST_LINK,
    host: ENV.RL_HOST,
    maps: ENV.RL_MAPS,
    auth: ENV.RL_AUTH,
  }))(rule, key, now);

export function getDb(): Database {
  return (db ??= createDb(ENV.DB));
}

export async function createAuth(database?: Database) {
  if (database) return createConfiguredAuth(ENV, database);
  return (auth ??= createConfiguredAuth(ENV, getDb()));
}
