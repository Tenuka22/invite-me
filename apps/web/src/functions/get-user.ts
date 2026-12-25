import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

import { HOST_COOKIE } from "@/lib/auth-client";

/** Whether a host has signed in on this browser before. A hint for what to draw first, never proof. */
export const wasHost = createServerFn({ method: "GET" }).handler(() => {
  const cookie = getCookie(HOST_COOKIE);
  // In development everyone is signed in until they sign out.
  return cookie === "1" || (import.meta.env.DEV && cookie !== "out");
});
