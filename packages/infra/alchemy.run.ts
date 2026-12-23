import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";

export const database = Cloudflare.D1.Database("db", {
  migrations: "../../packages/db/src/migrations",
});

/**
 * Browser Rendering (server-made PDFs) needs the Workers Paid plan; on a free account the worker
 * upload is rejected. Bind it only when ENABLE_BROWSER_PDF=true. Without it, the PDF route answers
 * 501 and the app falls back to printing from the browser.
 */
const browserPdf = process.env.ENABLE_BROWSER_PDF === "true";

export const server = Cloudflare.Worker("server", {
  main: "../../apps/server/src/index.ts",
  compatibility: {
    flags: ["nodejs_compat"],
  },
  env: {
    DB: database,
    ...(browserPdf ? { BROWSER: Cloudflare.Browser() } : {}),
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
    BETTER_AUTH_URL: Cloudflare.Worker.URL,
  },
  dev: {
    port: 4000,
  },
  domain: "invite-me-api.tenu22.dev",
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
      },
      dev: {
        port: 4001,
      },
      domain: "invite-me.tenu22.dev",
    });

    return {
      web: webWorker.url,
      server: serverWorker.url,
    };
  }),
);
