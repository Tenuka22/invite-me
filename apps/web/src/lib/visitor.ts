import { useEffect, useState } from "react";

import { wasHost } from "@/functions/get-user";
import { HOST_COOKIE, type SessionResponse, getSession } from "@/lib/auth-client";

export type Visitor = {
  signedIn: boolean;
  name: string | null;
  /** Probably a host, still being confirmed from the browser. Draw the signed-in shell with its loading state. */
  checking?: boolean;
};

const VISITOR: Visitor = { signedIn: false, name: null };

const firstName = (name: string | undefined) => name?.trim().split(/\s+/)[0] || null;

// In development everyone is signed in until they sign out.
const hasHostCookie = () => document.cookie.includes(`${HOST_COOKIE}=1`) || (import.meta.env.DEV && !document.cookie.includes(`${HOST_COOKIE}=out`));

/** Whether to draw the signed-in shell before anything is known. */
export const probablyHost = () => typeof document !== "undefined" && hasHostCookie();

/**
 * Who is probably looking at a page that is open to everyone. For a route's `beforeLoad`. No request: the
 * session cookie belongs to the API origin, so a server render can't see it, and only a host's browser asks.
 */
export async function loadVisitor(): Promise<Visitor> {
  const likely = typeof document === "undefined" ? await wasHost() : hasHostCookie();
  return likely ? { signedIn: true, name: null, checking: true } : VISITOR;
}

/** Confirms a probable host from the browser and fills in their name. A visitor who never signed in asks nothing. */
export function useVisitor(loaded: Visitor): Visitor {
  const [client, setClient] = useState<Visitor | null>(null);
  const checking = Boolean(loaded.checking);
  useEffect(() => {
    if (!checking) return;
    void getSession()
      .then((r: SessionResponse) => setClient(r.data ? { signedIn: true, name: firstName(r.data.user.name) } : VISITOR))
      .catch(() => setClient(VISITOR));
  }, [checking]);
  return checking ? (client ?? loaded) : loaded;
}
