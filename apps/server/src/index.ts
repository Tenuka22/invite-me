import { appRouter } from "@invite-me/api/routers/index";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import { onError } from "@orpc/server";
import { BatchHandlerPlugin } from "@orpc/server/plugins";
import { RPCHandler } from "@orpc/server/fetch";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";
import { Hono, type MiddlewareHandler } from "hono";
import { allowRequest } from "@invite-me/api/invites/rate-limit";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import { createContext } from "./context";
import { ENV } from "./env.server";
import { createAuth, getDb, limit } from "./services";
import { signInDeveloper, signInMethods } from "@invite-me/auth";

const app = new Hono();

app.use(logger());
/** Baseline security headers on every API response. */
app.use("*", async (c, next) => {
  await next();
  c.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("X-Frame-Options", "DENY");
  c.header("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'none'");
  c.header("Cross-Origin-Opener-Policy", "same-origin");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
});
app.use(
  "/*",
  cors({
    maxAge: 86_400,
    origin: ENV.CORS_ORIGIN,
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "x-orpc-batch"],
    credentials: true,
  }),
);

/** CSRF: auth and host cookies are SameSite=None, so cross-site requests carry them. Mutations must come from our web origin. */
const requireWebOrigin: MiddlewareHandler = async (c, next) => {
  if (c.req.method === "GET" || c.req.method === "OPTIONS") return next();
  if (c.req.header("origin") !== ENV.CORS_ORIGIN) {
    return c.json({ message: "Cross-site request blocked" }, 403);
  }
  return next();
};
app.use("/rpc/*", requireWebOrigin);
app.use("/api/*", requireWebOrigin);

/** Which sign-in methods are on, so the login page offers only those that work. */
app.get("/api/methods", (c) => {
  // The same for everyone, and it only changes with a deploy.
  c.header("Cache-Control", "public, max-age=300");
  return c.json(signInMethods(ENV));
});

/** Local development needs no sign-in. Not found on every deployment. */
app.post("/api/dev/sign-in", async (c) => (await signInDeveloper(ENV, await createAuth(), c.req.raw.headers)) ?? c.notFound());

/** Anything about one person's session stays out of shared caches. */
app.use("/api/auth/*", async (c, next) => {
  await next();
  c.header("Cache-Control", "private, no-store");
});

app.post("/api/auth/*", async (c, next) => {
  const retryAfter = await limit("auth", c.req.header("cf-connecting-ip") ?? "local");
  if (retryAfter === 0) return next();
  c.header("Retry-After", String(retryAfter));
  return c.json({ message: `Too many tries. Wait ${retryAfter} seconds, then try again.` }, 429);
});

/** Each code is an email someone receives, so limit them per address and per caller. */
const CODE_WINDOW_MS = 10 * 60_000;
app.post("/api/auth/email-otp/send-verification-otp", async (c, next) => {
  const body = (await c.req.raw.clone().json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const caller = c.req.header("cf-connecting-ip") ?? "local";
  const allowed = await Promise.all([
    allowRequest(getDb(), `code-to:${email}`, 3, CODE_WINDOW_MS),
    allowRequest(getDb(), `code-from:${caller}`, 20, CODE_WINDOW_MS),
  ]);
  if (allowed.includes(false)) return c.json({ message: "Too many codes. Wait 10 minutes, then try again." }, 429);
  return next();
});

app.on(["POST", "GET"], "/api/auth/*", async (c) => (await createAuth()).handler(c.req.raw));

// The public docs load Scalar from a CDN on the API origin, so keep them local-only.
const LOCAL_DOCS = /^https?:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(ENV.BETTER_AUTH_URL);
app.use("/api-reference*", async (c, next) => {
  if (!LOCAL_DOCS) return c.notFound();
  await next();
});

export const apiHandler = new OpenAPIHandler(appRouter, {
  plugins: LOCAL_DOCS
    ? [
        new OpenAPIReferencePlugin({
          schemaConverters: [new ZodToJsonSchemaConverter()],
        }),
      ]
    : [],
  interceptors: [
    onError((error) => {
      console.error(error);
    }),
  ],
});

export const rpcHandler = new RPCHandler(appRouter, {
  plugins: [new BatchHandlerPlugin()],
  interceptors: [
    onError((error) => {
      console.error(error);
    }),
  ],
});

app.use("/*", async (c, next) => {
  const context = await createContext({ context: c });

  const rpcResult = await rpcHandler.handle(c.req.raw, {
    prefix: "/rpc",
    context: context,
  });

  if (rpcResult.matched) {
    c.header("Cache-Control", "private, no-store");
    // Every per-call window is a minute long; the message in the body says exactly how long is left.
    if (rpcResult.response.status === 429) c.header("Retry-After", "60");
    return c.newResponse(rpcResult.response.body, rpcResult.response);
  }

  const apiResult = await apiHandler.handle(c.req.raw, {
    prefix: "/api-reference",
    context: context,
  });

  if (apiResult.matched) {
    return c.newResponse(apiResult.response.body, apiResult.response);
  }

  await next();
});

app.get("/", (c) => {
  return c.text("OK");
});

export default app;
