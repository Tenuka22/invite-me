import type { AppRouterClient } from "@invite-me/api/routers/index";
import { ORPCError, createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { BatchLinkPlugin } from "@orpc/client/plugins";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { MutationCache, QueryCache, QueryClient, hashKey } from "@tanstack/react-query";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { toast } from "@invite-me/ui/components/toast";

import { ENV } from "../env.public";
import { track, trackError } from "../lib/analytics";
import { getSession } from "../lib/auth-client";

/** "parties.create" from an oRPC mutation's key; what was sent is never read, as it holds guests' details. */
function actionName(mutationKey: readonly unknown[] | undefined) {
  const path = mutationKey?.[0];
  return Array.isArray(path) ? path.join(".") : "unknown";
}

export function createQueryClient() {
  const queryClient: QueryClient = new QueryClient({
    // Every host action is one event, recorded here so a new one is counted without remembering to.
    mutationCache: new MutationCache({
      onSuccess: (_data, _input, _context, mutation) => {
        track(actionName(mutation.options.mutationKey));
      },
      onError: (error, _input, _context, mutation) => {
        trackError(error, { action: actionName(mutation.options.mutationKey) });
      },
    }),
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (typeof window === "undefined") return;
        // Signed out: the page guard sends them to sign in, which says it better.
        if (error instanceof ORPCError && error.status === 401) return;
        trackError(error);
        toast.error(`Error: ${error.message}`, {
          action: {
            label: "Try again",
            onClick: () => {
              void queryClient.refetchQueries({ queryKey: query.queryKey });
            },
          },
        });
      },
      // The invitation list carries every card, so opening one of them needs no request of its own.
      onSuccess: (data, query) => {
        if (query.queryHash !== hashKey(orpc.invitations.list.queryKey())) return;
        for (const invitation of data as Awaited<ReturnType<AppRouterClient["invitations"]["list"]>>) {
          queryClient.setQueryData(orpc.invitations.get.queryKey({ input: { id: invitation.id } }), invitation);
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        // Asking again can't change a 401, 404 or 429; it only spends the daily allowance.
        retry: (failures, error) => typeof window !== "undefined" && failures < 2 && !(error instanceof ORPCError && error.status < 500),
      },
    },
  });
  return queryClient;
}

/**
 * The API answers only our own site. Browsers name it in `Origin`; a render on the server has to say so itself,
 * and passes the visitor's address on so rate limits count the visitor and not this Worker.
 */
const siteHeaders = createIsomorphicFn()
  .server((): Record<string, string> => {
    const request = getRequest();
    const ip = request.headers.get("cf-connecting-ip");
    return { origin: new URL(request.url).origin, ...(ip ? { "cf-connecting-ip": ip } : {}) };
  })
  .client((): Record<string, string> => ({}));

/** How to reach the API: from a server render, through the service binding when the Worker has one. */
export const apiFetch = createIsomorphicFn()
  .server(async (request: Request, init?: RequestInit): Promise<Response> => {
    // A variable, so builds without the Workers runtime don't try to resolve the module.
    const workers = "cloudflare:workers";
    const api = await import(/* @vite-ignore */ workers).then(
      (module) => (module as { env: { API?: { fetch: typeof fetch } } }).env.API,
      () => undefined,
    );
    return api ? api.fetch(request, init) : fetch(request, init);
  })
  .client((request: Request, init?: RequestInit) => fetch(request, init));

export const API_URL = ENV.VITE_SERVER_URL.replace(/\/$/, "");

const link = new RPCLink({
  url: `${API_URL}/rpc`,
  headers: siteHeaders,
  async fetch(url, options) {
    // In development the first request waits for the automatic sign-in.
    if (import.meta.env.DEV && typeof window !== "undefined") await getSession();
    return apiFetch(url, { ...options, credentials: "include" });
  },
  // Queries started in the same tick travel as one request, so one Worker invocation serves a whole page.
  plugins: [new BatchLinkPlugin({ groups: [{ condition: () => true, context: {} }], mode: "buffered", maxSize: 5 })],
});

export const client: AppRouterClient = createORPCClient(link);

export const orpc = createTanstackQueryUtils(client);
