import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { ENV } from "../env.public";
import { identifyUser, resetAnalytics } from "./analytics";

export const authClient = createAuthClient({
  baseURL: `${ENV.VITE_SERVER_URL.replace(/\/$/, "")}/api/auth`,
  plugins: [emailOTPClient()],
});

type SessionResult = ReturnType<typeof authClient.getSession>;
/** What `getSession` answers with: the session, or an error. */
export type SessionResponse = Awaited<SessionResult>;

/** Marks this browser as a host's, on the web app's own origin: the server render cannot see the API's session cookie. */
export const HOST_COOKIE = "invite-me-host";

function rememberHost(signedIn: boolean) {
  if (typeof document === "undefined") return;
  document.cookie = `${HOST_COOKIE}=1; path=/; samesite=lax; max-age=${signedIn ? 60 * 60 * 24 * 30 : 0}`;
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
    const result = authClient.getSession();
    cached = { at: Date.now(), result };
    // A failed lookup must not stick around for a minute.
    void result.then((r) => {
      if (!r.error) rememberHost(Boolean(r.data));
      if (r.data) identifyUser({ id: r.data.user.id, name: r.data.user.name, email: r.data.user.email });
      if (!r.data && cached?.result === result) cached = null;
    });
  }
  return cached.result;
}

export function clearSession() {
  resetAnalytics();
  cached = null;
  rememberHost(false);
}
