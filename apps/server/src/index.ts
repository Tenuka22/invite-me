import { appRouter } from "@invite-me/api/routers/index";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";
import { Hono, type MiddlewareHandler } from "hono";
import { allowRequest } from "@invite-me/api/invites/rate-limit";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import { createContext } from "./context";
import { ENV } from "./env.server";
import { createAuth, getDb } from "./services";
import { signInMethods } from "@invite-me/auth";

const app = new Hono();

app.use(logger());
app.use(
  "/*",
  cors({
    maxAge: 86_400,
    origin: ENV.CORS_ORIGIN,
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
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
app.get("/api/methods", (c) => c.json(signInMethods(ENV)));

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

export const apiHandler = new OpenAPIHandler(appRouter, {
  plugins: [
    new OpenAPIReferencePlugin({
      schemaConverters: [new ZodToJsonSchemaConverter()],
    }),
  ],
  interceptors: [
    onError((error) => {
      console.error(error);
    }),
  ],
});

export const rpcHandler = new RPCHandler(appRouter, {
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
