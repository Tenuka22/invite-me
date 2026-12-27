import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import type { Database } from "@invite-me/db";
import * as schema from "@invite-me/db/schema/auth";
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins/email-otp";

import { type EmailConfig, canSendEmail, isLocal, sendEmail } from "./email";

const CODE_MINUTES = 10;

/**
 * The email plugin also sends mail from these paths, which the app never uses. Each one would be a
 * second way to make the server email an address, outside the per-address limit on sign-in codes.
 */
const UNUSED_EMAIL_PATHS = [
  "/email-otp/request-password-reset",
  "/forget-password/email-otp",
  "/email-otp/reset-password",
  "/email-otp/request-email-change",
  "/email-otp/change-email",
  "/email-otp/verify-email",
  "/email-otp/check-verification-otp",
];

export type AuthConfig = EmailConfig & {
  BETTER_AUTH_SECRET: string;
  CORS_ORIGIN: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
};

/** Which providers have credentials on this deployment, so the login page offers only those that can work. */
export function signInMethods(env: AuthConfig) {
  return {
    google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    github: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
    email: canSendEmail(env),
  };
}

export function createAuth(
  env: AuthConfig,
  database: Database,
  desktopOrigins: readonly string[] = [],
) {
  return betterAuth({
    database: drizzleAdapter(database, { provider: "sqlite", schema }),
    trustedOrigins: [env.CORS_ORIGIN, ...desktopOrigins],
    disabledPaths: UNUSED_EMAIL_PATHS,
    // Hosts stay signed in for a month; the sliding window refreshes once a day.
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      // A signed cookie carries the session for five minutes, so most requests skip the database lookup.
      cookieCache: { enabled: true, maxAge: 60 * 5 },
    },
    account: {
      accountLinking: {
        enabled: true,
        // A signed-in host may connect a Google or GitHub account that uses another address. Without a session, only
        // the same address joins two accounts, and only when both sides have confirmed it. No provider is trusted past that.
        allowDifferentEmails: true,
      },
    },
    // A provider is enabled only when both of its values are set.
    socialProviders: {
      ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
        : {}),
      ...(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
        ? { github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET } }
        : {}),
    },
    plugins: canSendEmail(env)
      ? [
          emailOTP({
            otpLength: 6,
            expiresIn: CODE_MINUTES * 60,
            allowedAttempts: 3,
            storeOTP: "hashed",
            sendVerificationOTP: ({ email, otp }) =>
              sendEmail(env, {
                to: email,
                subject: `${otp} is your Invite Me code`,
                text: `Your Invite Me sign-in code is ${otp}\n\nIt works for ${CODE_MINUTES} minutes. If you didn't ask for it, ignore this email: nobody can sign in without the code.`,
              }),
          }),
        ]
      : [],
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    advanced: {
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        httpOnly: true,
      },
    },
  });
}

const DEV_EMAIL = "dev@localhost.test";

type CodeApi = {
  createVerificationOTP: (input: { body: { email: string; type: "sign-in" } }) => Promise<string>;
  signInEmailOTP: (input: { body: { email: string; otp: string; name: string }; headers: Headers; asResponse: true }) => Promise<Response>;
};

/**
 * Signs a developer in on their own machine, creating the account the first time. It asks for an email code and
 * uses it straight away, so the session is an ordinary one. Null anywhere but on localhost.
 */
export async function signInDeveloper(env: AuthConfig, auth: ReturnType<typeof createAuth>, headers: Headers): Promise<Response | null> {
  if (!isLocal(env)) return null;
  // The email plugin is always on locally, but its presence depends on the env, so the types can't know.
  const api = auth.api as unknown as CodeApi;
  const otp = await api.createVerificationOTP({ body: { email: DEV_EMAIL, type: "sign-in" } });
  return api.signInEmailOTP({ body: { email: DEV_EMAIL, otp, name: "Dev" }, headers, asResponse: true });
}

export type Session = ReturnType<typeof createAuth>["$Infer"]["Session"];
