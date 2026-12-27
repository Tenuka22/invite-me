import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";

export const database = Cloudflare.D1.Database("db", {
  migrations: "../../packages/db/src/migrations",
});

/** Workers rate limiting: counted at the edge, with no D1 writes. Numbers match `RULES` in packages/api. */
const perMinute = (name: string, namespaceId: number, limit: number) =>
  Cloudflare.RateLimit(name, { namespaceId, simple: { limit, period: 60 } });

export const server = Cloudflare.Worker("server", {
  main: "../../apps/server/src/index.ts",
  compatibility: {
    flags: ["nodejs_compat"],
  },
  env: {
    DB: database,
    RL_GUEST_IP: perMinute("RL_GUEST_IP", 41001, 240),
    RL_GUEST_LINK: perMinute("RL_GUEST_LINK", 41002, 30),
    RL_HOST: perMinute("RL_HOST", 41003, 120),
    RL_MAPS: perMinute("RL_MAPS", 41004, 20),
    RL_AUTH: perMinute("RL_AUTH", 41005, 30),
    CORS_ORIGIN: Config.String("CORS_ORIGIN"),
    BETTER_AUTH_SECRET: Config.Redacted("BETTER_AUTH_SECRET"),
    INVITE_LINK_KEY: Config.Redacted("INVITE_LINK_KEY"),
    GOOGLE_CLIENT_ID: Config.String("GOOGLE_CLIENT_ID").pipe(Config.withDefault("")),
    GOOGLE_CLIENT_SECRET: Config.Redacted("GOOGLE_CLIENT_SECRET").pipe(
      Config.withDefault(Redacted.make("")),
    ),
    GITHUB_CLIENT_ID: Config.String("GITHUB_CLIENT_ID").pipe(Config.withDefault("")),
    GITHUB_CLIENT_SECRET: Config.Redacted("GITHUB_CLIENT_SECRET").pipe(
      Config.withDefault(Redacted.make("")),
    ),
    RESEND_API_KEY: Config.Redacted("RESEND_API_KEY").pipe(Config.withDefault(Redacted.make(""))),
    EMAIL_FROM: Config.String("EMAIL_FROM").pipe(Config.withDefault("")),
    // Who may open the admin pages. Kept in Infisical; empty means nobody.
    ADMIN_EMAIL: Config.String("ADMIN_EMAIL").pipe(Config.withDefault("")),
    BETTER_AUTH_URL: Cloudflare.Worker.URL,
  },
  dev: {
    port: 4000,
  },
  domain: process.env.API_DOMAIN ?? "invite-me-api.tenu22.dev",
});

export type ServerEnv = Cloudflare.InferEnv<typeof server>;

export default Alchemy.Stack(
  "invite-me",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const serverWorker = yield* server;
    const webWorker = yield* Cloudflare.Website.Vite("web", {
      rootDir: "../../apps/web",
      compatibility: {
        flags: ["nodejs_compat", "global_fetch_strictly_public"],
      },
      env: {
        VITE_SERVER_URL: serverWorker.url.as<string>(),
        VITE_POSTHOG_KEY: Config.String("VITE_POSTHOG_KEY").pipe(Config.withDefault("")),
        VITE_POSTHOG_HOST: Config.String("VITE_POSTHOG_HOST").pipe(Config.withDefault("https://eu.i.posthog.com")),
        // Server renders call the API through this binding: no second billed request.
        API: serverWorker,
      },
      dev: {
        port: 4001,
      },
      domain: process.env.WEB_DOMAIN ?? "invite-me.tenu22.dev",
    });

    return {
      web: webWorker.url,
      server: serverWorker.url,
    };
  }),
);
