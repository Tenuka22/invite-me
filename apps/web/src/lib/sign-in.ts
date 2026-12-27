import { queryOptions } from "@tanstack/react-query";

import { API_URL, apiFetch } from "@/utils/orpc";

export const PROVIDER_NAME = { google: "Google", github: "GitHub" } as const;
export type Provider = keyof typeof PROVIDER_NAME;
export const PROVIDERS = Object.keys(PROVIDER_NAME) as Provider[];
type Methods = Record<Provider | "email", boolean>;

/** Ask the server which providers have credentials. If it can't be reached, offer none rather than a button that fails. */
async function fetchMethods(): Promise<Methods> {
  try {
    const response = await apiFetch(new Request(`${API_URL}/api/methods`));
    if (!response.ok) throw new Error("methods unavailable");
    return (await response.json()) as Methods;
  } catch {
    return { google: false, github: false, email: false };
  }
}

export const methodsQuery = queryOptions({ queryKey: ["sign-in-methods"], queryFn: fetchMethods, staleTime: 5 * 60_000, refetchOnWindowFocus: false });

/** What to say when a provider sends someone back with an error in the address. */
export function signInProblem(code: string): string {
  switch (code) {
    case "account_not_linked":
    case "account not linked":
    case "unable_to_link_account":
      return "That account's email isn't confirmed with the provider, or it belongs to an account here that isn't confirmed. Sign in the way you did before, then connect it from your profile.";
    case "account_already_linked_to_different_user":
      return "That account already signs in to someone else's Invite Me account.";
    case "email_not_found":
      return "The provider didn't share an email address. Allow it, then try again.";
    case "access_denied":
      return "You closed the provider's page before finishing. Nothing changed.";
    default:
      return "The provider didn't finish. Please try again.";
  }
}
