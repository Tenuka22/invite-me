import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { ENV } from "../env.public";
import { identifyUser, resetAnalytics } from "./analytics";

export const authClient = createAuthClient({
  baseURL: `${ENV.VITE_SERVER_URL.replace(/\/$/, "")}/api/auth`,
  plugins: [emailOTPClient()],
});

type SessionResult = Promise<SessionResponse>;
/** What `getSession` answers with: the session, or an error. */
export type SessionResponse = Awaited<ReturnType<typeof authClient.getSession>>;

/** Marks this browser as a host's, on the web app's own origin: the server render cannot see the API's session cookie. */
export const HOST_COOKIE = "invite-me-host";

function rememberHost(signedIn: boolean) {
  if (typeof document === "undefined") return;
  document.cookie = `${HOST_COOKIE}=1; path=/; samesite=lax; max-age=${signedIn ? 60 * 60 * 24 * 30 : 0}`;
}

/**
 * Local development only, and gone from production builds: the API signs a developer in, so `bun run dev` opens
 * signed in. Signing out is remembered until the browser closes, to look at the signed-out pages.
 */
const DEV_OUT = `${HOST_COOKIE}=out`;

export async function devSignIn() {
  if (!import.meta.env.DEV) return;
  await fetch(`${ENV.VITE_SERVER_URL.replace(/\/$/, "")}/api/dev/sign-in`, { method: "POST", credentials: "include" });
  cached = null;
  rememberHost(true);
}

async function fetchSession(): Promise<SessionResponse> {
  const session = await authClient.getSession();
  if (!import.meta.env.DEV || session.data || document.cookie.includes(DEV_OUT)) return session;
  await devSignIn();
  return authClient.getSession();
}

let cached: { at: number; result: SessionResult } | null = null;

/** As long as the signed cookie that carries the session, so asking again also renews it. */
const SESSION_MS = 5 * 60_000;

/**
 * The session, fetched at most once in five minutes. Every route guard asks for it, and each ask is a
 * round trip to the server, so repeat asks within a navigation reuse the first answer.
 */
export function getSession(): SessionResult {
  if (!cached || Date.now() - cached.at > SESSION_MS) {
    const result = fetchSession();
    cached = { at: Date.now(), result };
    // A failed lookup must not stick around for a minute.
    void result.then((r) => {
      // Signed out on purpose in development stays that way: this would wipe the note of it.
      const stayOut = import.meta.env.DEV && !r.data && document.cookie.includes(DEV_OUT);
      if (!r.error && !stayOut) rememberHost(Boolean(r.data));
      if (r.data) identifyUser({ id: r.data.user.id, name: r.data.user.name, email: r.data.user.email });
      if (!r.data && cached?.result === result) cached = null;
    });
  }
  return cached.result;
}

/** Asks for the session again next time, after something in it changed. */
export function refreshSession() {
  cached = null;
}

export function clearSession() {
  resetAnalytics();
  cached = null;
  rememberHost(false);
  if (import.meta.env.DEV) document.cookie = `${DEV_OUT}; path=/; samesite=lax`;
}
