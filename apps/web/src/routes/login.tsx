import { PRESETS as PRESET_IDS, type PresetId } from "@invite-me/api/invites/card";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";

import { Brand } from "@/components/brand";
import { EmailSignIn } from "@/components/email-sign-in";
import { GitHubMark } from "@/components/github-mark";
import { GoogleMark } from "@/components/google-mark";
import { LoginSkeleton, SignInArt, SignInSkeleton } from "@/components/skeletons";
import { toast } from "@invite-me/ui/components/toast";
import { Button } from "@invite-me/ui/components";

import { authClient, devSignIn, getSession } from "@/lib/auth-client";
import { PROVIDER_NAME, PROVIDERS, type Provider, methodsQuery, signInProblem } from "@/lib/sign-in";
import { loadVisitor } from "@/lib/visitor";
import { PRESETS } from "@/presets";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in · Invite Me" }, { name: "robots", content: "noindex, follow" }] }),
  validateSearch: (search: Record<string, unknown>): { next?: string; error?: string } => ({
    error: typeof search.error === "string" ? search.error : undefined,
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

/** The design a visitor tapped "Use this design" on, carried through sign-in in the return path. */
function pickedDesign(returnTo: string): PresetId | null {
  const value = new URLSearchParams(returnTo.split("?")[1] ?? "").get("preset");
  return PRESET_IDS.find((id) => id === value) ?? null;
}

function LoginPage() {
  const { next: returnTo = "/invitations", error: problem } = Route.useSearch();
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
  const available = PROVIDERS.filter((provider) => methods?.[provider]);

  async function signIn(provider: Provider) {
    setBusy(provider);
    const { error } = await authClient.signIn.social({
      provider,
      callbackURL: `${window.location.origin}${returnTo}`,
      errorCallbackURL: `${window.location.origin}/login?next=${encodeURIComponent(returnTo)}`,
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

        {problem ? (
          <p role="alert" className="w-full max-w-md rounded-lg bg-danger-soft px-4 py-3 text-label text-danger">
            {signInProblem(problem)}
          </p>
        ) : null}

        <div className="grid w-full max-w-md gap-3">
          {methods === null ? <SignInSkeleton /> : null}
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

      <SignInArt />
    </main>
  );
}
