import { expect, test } from "bun:test";

import { createAuth, signInDeveloper } from "@invite-me/auth";
import { testDb } from "@invite-me/api/invites/test-db";

const env = (url: string) => ({ BETTER_AUTH_URL: url, CORS_ORIGIN: "http://localhost:4001", BETTER_AUTH_SECRET: "a-secret-only-for-this-test-0123456789", GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "", GITHUB_CLIENT_ID: "", GITHUB_CLIENT_SECRET: "" });

test("a developer is signed in on localhost, and stays the same person", async () => {
  const { db } = testDb();
  const local = env("http://localhost:4000");
  const auth = createAuth(local, db);
  const people = [];
  for (let i = 0; i < 2; i++) {
    const response = await signInDeveloper(local, auth, new Headers());
    const cookie = response!.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    people.push((await auth.api.getSession({ headers: new Headers({ cookie }) }))?.user.id);
  }
  expect(people[0]).toBeString();
  expect(people[1]).toBe(people[0]!);
});

test("a deployed address never signs anyone in", async () => {
  const { db } = testDb();
  for (const url of ["https://invite-me-api.tenu22.dev", "https://localhost.example.com", "https://example.com/localhost"]) {
    expect(await signInDeveloper(env(url), createAuth(env(url), db), new Headers())).toBeNull();
  }
});
