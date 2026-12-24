// Alchemy validates deployment inputs with Varlock; Workers use native env bindings.
import type { PublicCoercedEnvSchema } from "./env";

export const ENV = {
  VITE_SERVER_URL: import.meta.env.VITE_SERVER_URL!,
  VITE_POSTHOG_KEY: import.meta.env.VITE_POSTHOG_KEY ?? "",
  VITE_POSTHOG_HOST: import.meta.env.VITE_POSTHOG_HOST || "https://eu.i.posthog.com",
} satisfies Pick<PublicCoercedEnvSchema, "VITE_SERVER_URL" | "VITE_POSTHOG_KEY" | "VITE_POSTHOG_HOST">;
