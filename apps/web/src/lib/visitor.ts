import { useEffect, useState } from "react";

import { getUser, wasHost } from "@/functions/get-user";
import { HOST_COOKIE, type SessionResponse, getSession } from "@/lib/auth-client";

export type Visitor = {
  signedIn: boolean;
  name: string | null;
  /** Probably a host, still being confirmed from the browser. Draw the signed-in shell with its loading state. */
  checking?: boolean;
};

const VISITOR: Visitor = { signedIn: false, name: null };

const firstName = (name: string | undefined) => name?.trim().split(/\s+/)[0] || null;

/** Who is looking at a page that is open to everyone. For a route's `beforeLoad`. */
export async function loadVisitor(): Promise<Visitor> {
  // An account service that cannot be reached answers nothing here; the browser asks again.
  const session = await getUser().catch(() => null);
  if (session) return { signedIn: true, name: firstName(session.user.name) };
  const likely = typeof document === "undefined" ? await wasHost() : document.cookie.includes(`${HOST_COOKIE}=1`);
  return likely ? { signedIn: true, name: null, checking: true } : VISITOR;
}

/** The session cookie belongs to the API origin. When the server render could not see it, ask from the browser and upgrade. */
export function useVisitor(loaded: Visitor): Visitor {
  const [client, setClient] = useState<Visitor | null>(null);
  const known = loaded.signedIn && !loaded.checking;
  useEffect(() => {
    if (known) return;
    void getSession()
      .then((r: SessionResponse) => setClient(r.data ? { signedIn: true, name: firstName(r.data.user.name) } : VISITOR))
      .catch(() => setClient(VISITOR));
  }, [known]);
  return known ? loaded : (client ?? loaded);
}
