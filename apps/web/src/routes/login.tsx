import { PRESETS as PRESET_IDS, type PresetId } from "@invite-me/api/invites/card";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";

import { Brand } from "@/components/brand";
import { EmailSignIn } from "@/components/email-sign-in";
import { GitHubMark } from "@/components/github-mark";
import { LoginSkeleton } from "@/components/skeletons";
import { toast } from "@invite-me/ui/components/toast";
import { Button, Skeleton } from "@invite-me/ui/components";

import { HeroSheaf } from "@/components/betel";
import { PeopleGroup } from "@/components/person-avatar";
import { authClient, devSignIn, getSession } from "@/lib/auth-client";
import { loadVisitor } from "@/lib/visitor";
import { PRESETS } from "@/presets";
import { API_URL, apiFetch } from "@/utils/orpc";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in · Invite Me" }, { name: "robots", content: "noindex, follow" }] }),
  validateSearch: (search: Record<string, unknown>): { next?: string } => ({
    next:
      typeof search.next === "string" && search.next.startsWith("/") && !search.next.startsWith("//")
        ? search.next
        : undefined,
  }),
  // Fetched with the page. On a client navigation it isn't waited for: the page has its own placeholder.
  loader: async ({ context }) => {
    const methods = context.queryClient.prefetchQuery(methodsQuery);
    if (typeof window === "undefined") await methods;
  },
  component: LoginPage,
  pendingComponent: LoginSkeleton,
});

type Provider = "google" | "github";
type Methods = Record<Provider | "email", boolean>;

const PROVIDER_NAME: Record<Provider, string> = { google: "Google", github: "GitHub" };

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

const methodsQuery = queryOptions({ queryKey: ["sign-in-methods"], queryFn: fetchMethods, staleTime: 5 * 60_000, refetchOnWindowFocus: false });

/** The design a visitor tapped "Use this design" on, carried through sign-in in the return path. */
function pickedDesign(returnTo: string): PresetId | null {
  const value = new URLSearchParams(returnTo.split("?")[1] ?? "").get("preset");
  return PRESET_IDS.find((id) => id === value) ?? null;
}

function LoginPage() {
  const { next: returnTo = "/invitations" } = Route.useSearch();
  const design = pickedDesign(returnTo);
  const signInMethods = useQuery(methodsQuery);
  // Kept while it is fetched again, so the email form is never taken away mid-code.
  const methods = signInMethods.data ?? null;
  const navigate = useNavigate();
  // Someone already signed in has no use for this page. Only a browser that has been a host's asks.
  useEffect(() => {
    void loadVisitor().then(async (visitor) => {
      if (visitor.checking && (await getSession()).data) await navigate({ href: returnTo, replace: true });
    });
  }, [navigate, returnTo]);
  const [busy, setBusy] = useState<Provider>();
  const available = (Object.keys(PROVIDER_NAME) as Provider[]).filter((provider) => methods?.[provider]);

  async function signIn(provider: Provider) {
    setBusy(provider);
    const { error } = await authClient.signIn.social({
      provider,
      callbackURL: `${window.location.origin}${returnTo}`,
    });
    // On success the browser is already leaving for the provider.
    if (error) {
      setBusy(undefined);
      toast.error(`Could not sign in with ${PROVIDER_NAME[provider]}`, { description: error.message });
    }
  }

  return (
    <main className="grid min-h-svh md:grid-cols-2">
      <div className="mx-auto grid w-full max-w-lg content-center justify-items-start gap-8 px-6 py-12 lg:max-w-xl">
        <Brand withName />
        <div className="grid max-w-md gap-4">
          <h1 className="text-balance font-ceremony text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] tracking-[-0.015em]">Sign in to send your invitations.</h1>
          <p className="text-pretty text-lead text-text-muted">
            {design ? `${PRESETS[design].name} is ready for your names. ` : ""}No password to remember.
          </p>
        </div>

        <div className="grid w-full max-w-md gap-3">
          {methods === null ? (
            <div role="status" aria-busy="true" aria-label="Checking sign-in options">
              <Skeleton className="h-12 w-full" />
            </div>
          ) : null}
          {import.meta.env.DEV ? (
            <Button size="lg" className="w-full" onClick={() => void devSignIn().then(() => navigate({ href: returnTo, replace: true }))}>
              Continue as a developer
            </Button>
          ) : null}
          {available.map((provider) => (
            <Button
              key={provider}
              variant="secondary"
              size="lg"
              className="w-full"
              disabled={busy !== undefined && busy !== provider}
              loading={busy === provider}
              icon={provider === "google" ? <GoogleMark aria-hidden className="size-5" /> : <GitHubMark aria-hidden className="size-5" />}
              onClick={() => void signIn(provider)}
            >
              {busy === provider ? "Opening…" : `Continue with ${PROVIDER_NAME[provider]}`}
            </Button>
          ))}
          {methods?.email ? (
            <>
              {available.length > 0 ? <p className="border-t border-border pt-4 text-label text-text-muted">Or get a code by email.</p> : null}
              <EmailSignIn returnTo={returnTo} />
            </>
          ) : null}
        </div>

        {methods && available.length === 0 && !methods.email ? (
          <div className="grid w-full max-w-md justify-items-start gap-4 border-t border-border pt-5">
            <TriangleAlert className="size-6" strokeWidth={2} aria-hidden />
            <div className="grid gap-1">
              <h2 className="font-ceremony text-heading leading-tight">Sign-in isn't available</h2>
              <p className="text-pretty text-label text-text-muted">We could not find a sign-in method on this server. Please try again in a moment.</p>
            </div>
            <Button variant="secondary" loading={signInMethods.isFetching} onClick={() => void signInMethods.refetch()}>
              Try again
            </Button>
          </div>
        ) : null}
      </div>

      {/* The sheaf, and some of the people you might ask. Decorative. */}
      <div aria-hidden className="relative hidden overflow-hidden bg-young md:block">
        <div className="absolute left-[8%] top-[10%]">
          <PeopleGroup names={["Silva family", "Aunty Nirmala", "Uncle Ranjith", "Kasun & Dilini", "Perera family"]} size={84} max={5} />
        </div>
        <HeroSheaf className="absolute bottom-[-4vw] left-1/2 w-[max(62vw,90svh)] -translate-x-1/2" />
      </div>
    </main>
  );
}

function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path
        fill="#4285F4"
        d="M23.06 12.25c0-.85-.08-1.67-.22-2.45H12v4.63h6.2a5.3 5.3 0 0 1-2.3 3.48v2.9h3.72c2.17-2 3.44-4.95 3.44-8.56Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.1 0 5.7-1.03 7.62-2.79l-3.72-2.89c-1.03.69-2.35 1.1-3.9 1.1-3 0-5.54-2.03-6.44-4.75H1.7v2.98A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.56 14.67a7.2 7.2 0 0 1 0-4.6V7.09H1.7a12 12 0 0 0 0 10.56l3.86-2.98Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.69 0 3.2.58 4.4 1.72l3.3-3.3C17.7 1.24 15.1 0 12 0 7.35 0 3.32 2.67 1.7 7.09l3.86 2.98C6.46 7.3 9 4.77 12 4.77Z"
      />
    </svg>
  );
}
