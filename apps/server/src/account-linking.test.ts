import { afterEach, expect, spyOn, test } from "bun:test";

import { createAuth } from "@invite-me/auth";
import { testDb } from "@invite-me/api/invites/test-db";
import { account, user } from "@invite-me/db/schema/auth";

const API = "https://api.example.com";
const WEB = "https://web.example.com";
const env = {
  BETTER_AUTH_URL: API,
  CORS_ORIGIN: WEB,
  BETTER_AUTH_SECRET: "a-secret-only-for-this-test-0123456789",
  GOOGLE_CLIENT_ID: "google",
  GOOGLE_CLIENT_SECRET: "google-secret",
  GITHUB_CLIENT_ID: "github",
  GITHUB_CLIENT_SECRET: "github-secret",
};

let github: { mockRestore(): void } | undefined;
afterEach(() => github?.mockRestore());

/** GitHub's side of a sign-in, for one person. */
function answerAsGitHub(id: number, email: string, verified: boolean) {
  github = spyOn(globalThis, "fetch").mockImplementation((async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.includes("/login/oauth/access_token")) return Response.json({ access_token: "token", token_type: "bearer", scope: "read:user,user:email" });
    if (url.endsWith("/user/emails")) return Response.json([{ email, primary: true, verified, visibility: "private" }]);
    if (url.endsWith("/user")) return Response.json({ id, login: "nimali", name: "Nimali", email, avatar_url: "https://example.com/a.png" });
    throw new Error(`Unexpected request to ${url}`);
  }) as typeof fetch);
}

/** The cookies a browser would keep: an emptied one is a deleted one. */
const cookiesOf = (response: Response) => response.headers.getSetCookie().map((c) => c.split(";")[0]!).filter((c) => !c.endsWith("=")).join("; ");

/** Goes to GitHub and back. `path` is the sign-in button's or the profile's. Answers with where the browser ends up. */
async function throughGitHub(auth: ReturnType<typeof createAuth>, path: "/sign-in/social" | "/link-social", session = "") {
  const start = await auth.handler(
    new Request(`${API}/api/auth${path}`, {
      method: "POST",
      headers: { origin: WEB, "content-type": "application/json", cookie: session },
      body: JSON.stringify({ provider: "github", callbackURL: `${WEB}/invitations`, errorCallbackURL: `${WEB}/login` }),
    }),
  );
  const { url } = (await start.json()) as { url: string };
  const state = new URL(url).searchParams.get("state");
  const back = await auth.handler(new Request(`${API}/api/auth/callback/github?code=code&state=${state}`, { headers: { cookie: [session, cookiesOf(start)].filter(Boolean).join("; ") } }));
  return { to: back.headers.get("location") ?? "", cookie: cookiesOf(back) };
}

/** Someone who has only ever signed in with Google. */
async function googleHost() {
  const { db, addUser } = testDb();
  const id = addUser("Nimali", "nimali@example.com");
  await db.update(user).set({ emailVerified: true });
  const google = { id: "g", accountId: "google-1", providerId: "google", userId: id };
  await db.insert(account).values(google);
  const providers = async () => (await db.select().from(account)).filter((a) => a.userId === id).map((a) => a.providerId).sort();
  return { db, id, google, providers, auth: createAuth(env, db) };
}

test("a Google host who signs in with GitHub gets the same account", async () => {
  const { db, id, auth, providers } = await googleHost();
  answerAsGitHub(7, "nimali@example.com", true);
  const { to, cookie } = await throughGitHub(auth, "/sign-in/social");
  expect(to).toBe(`${WEB}/invitations`);
  expect((await auth.api.getSession({ headers: new Headers({ cookie }) }))?.user.id).toBe(id);
  expect(await providers()).toEqual(["github", "google"]);
  expect(await db.select().from(user)).toHaveLength(1);
});

test("an address GitHub hasn't confirmed doesn't open somebody's account", async () => {
  const { auth, providers } = await googleHost();
  answerAsGitHub(666, "nimali@example.com", false);
  const { to } = await throughGitHub(auth, "/sign-in/social");
  expect(to).toStartWith(`${WEB}/login?error=`);
  expect(await providers()).toEqual(["google"]);
});

test("a signed-in host can connect a GitHub account with another address", async () => {
  const { db, google, auth, providers } = await googleHost();
  // Signed in through GitHub once, then disconnected, so there is an ordinary session to connect from.
  answerAsGitHub(7, "nimali@example.com", true);
  const { cookie } = await throughGitHub(auth, "/sign-in/social");
  await db.delete(account);
  await db.insert(account).values(google);
  github?.mockRestore();

  answerAsGitHub(8, "work@example.com", true);
  expect((await throughGitHub(auth, "/link-social", cookie)).to).toBe(`${WEB}/invitations`);
  expect(await providers()).toEqual(["github", "google"]);
  expect((await db.select().from(user)).map((u) => u.email)).toEqual(["nimali@example.com"]);
});
