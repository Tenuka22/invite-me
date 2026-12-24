import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

import { HOST_COOKIE } from "@/lib/auth-client";
import { authMiddleware } from "@/middleware/auth";

/** Whether a host has signed in on this browser before. A hint for what to draw first, never proof. */
export const wasHost = createServerFn({ method: "GET" }).handler(() => getCookie(HOST_COOKIE) === "1");

export const getUser = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    return context.session;
  });
