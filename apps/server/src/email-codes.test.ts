import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";

import { createAuth } from "@invite-me/auth";
import { testDb } from "@invite-me/api/invites/test-db";

const ORIGIN = "http://localhost:4001";
const env = {
  BETTER_AUTH_URL: "http://localhost:4000",
  CORS_ORIGIN: ORIGIN,
  BETTER_AUTH_SECRET: "a-secret-only-for-this-test-0123456789",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  GITHUB_CLIENT_ID: "",
  GITHUB_CLIENT_SECRET: "",
};

// A local send is printed as "[email] to=… subject=…" and then the body, so the console is the outbox.
const outbox: string[] = [];
let logSpy: { mockRestore(): void };
beforeEach(() => {
  outbox.length = 0;
  logSpy = spyOn(console, "log").mockImplementation((line: unknown) => {
    if (String(line).startsWith("[email]")) outbox.push(String(line));
  });
});
afterEach(() => logSpy.mockRestore());

async function post(auth: { handler(request: Request): Promise<Response> }, path: string, body: unknown) {
  return auth.handler(
    new Request(`http://localhost:4000/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify(body),
    }),
  );
}

test("the unused email paths send nothing and do not exist", async () => {
  const { db, addUser } = testDb();
  const email = "host@example.com";
  addUser("Host", email);
  const auth = createAuth(env, db);

  const requests: [string, unknown][] = [
    ["/email-otp/request-password-reset", { email }],
    ["/forget-password/email-otp", { email }],
    ["/email-otp/request-email-change", { email, newEmail: "other@example.com" }],
    ["/email-otp/verify-email", { email, otp: "123456" }],
  ];
  for (const [path, body] of requests) {
    expect((await post(auth, path, body)).status).toBe(404);
  }
  expect(outbox).toHaveLength(0);
});

test("email sign-in still sends a code and signs the host in", async () => {
  const { db, addUser } = testDb();
  const email = "host@example.com";
  addUser("Host", email);
  const auth = createAuth(env, db);

  expect((await post(auth, "/email-otp/send-verification-otp", { email, type: "sign-in" })).status).toBe(200);
  const otp = outbox[0]?.match(/Your Invite Me sign-in code is (\d{6})/)?.[1];
  expect(otp).toBeString();

  const res = await post(auth, "/sign-in/email-otp", { email, otp });
  expect(res.status).toBe(200);
  expect(res.headers.getSetCookie().length).toBeGreaterThan(0);
});
