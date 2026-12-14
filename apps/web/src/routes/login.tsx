import { PRESETS as PRESET_IDS, type PresetId } from "@invite-me/api/invites/card";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { BrandMark } from "@/components/brand";
import { InvitationCard } from "@/components/invitation-card";
import { LoginSkeleton } from "@/components/skeletons";
import { toast } from "@invite-me/ui/components/toast";
import { Button, EmptyState, Skeleton } from "@invite-me/ui/components";
import { ENV } from "@/env.public";
import { authClient, getSession } from "@/lib/auth-client";
import { PRESETS } from "@/presets";
import { SAMPLE_PARTY, sampleCard } from "@/presets/sample";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({ meta: [{ title: "Sign in · Invite Me" }] }),
  validateSearch: (search: Record<string, unknown>): { next?: string } => ({
    next:
      typeof search.next === "string" && search.next.startsWith("/") && !search.next.startsWith("//")
        ? search.next
        : undefined,
  }),
  beforeLoad: async ({ search }) => {
    let signedIn = false;
    try {
      signedIn = Boolean((await getSession()).data?.session);
    } catch {
      // The account service is unreachable. Show the sign-in page anyway: an error screen here is a
      // dead end, and the page itself tells the visitor what is happening.
    }
    if (signedIn) throw redirect({ href: search.next ?? "/invitations" });
  },
  component: LoginPage,
  pendingComponent: LoginSkeleton,
  pendingMs: 0,
  pendingMinMs: 250,
});

type Provider = "google" | "github";
type Methods = Record<Provider, boolean>;

const PROVIDER_NAME: Record<Provider, string> = { google: "Google", github: "GitHub" };

/** Ask the server which providers have credentials. If it can't be reached, offer none rather than a button that fails. */
async function fetchMethods(): Promise<Methods> {
  try {
    const response = await fetch(`${ENV.VITE_SERVER_URL.replace(/\/$/, "")}/api/methods`);
    if (!response.ok) throw new Error("methods unavailable");
    return (await response.json()) as Methods;
  } catch {
    return { google: false, github: false };
  }
}

/** The design a visitor tapped "Use this design" on, carried through sign-in in the return path. */
function pickedDesign(returnTo: string): PresetId | null {
  const value = new URLSearchParams(returnTo.split("?")[1] ?? "").get("preset");
  return PRESET_IDS.find((id) => id === value) ?? null;
}

function LoginPage() {
  const { next: returnTo = "/invitations" } = Route.useSearch();
  const design = pickedDesign(returnTo);
  const preview = useMemo(() => sampleCard(design ?? "beira-dusk"), [design]);
  const [methods, setMethods] = useState<Methods | null>(null);
  useEffect(() => {
    void fetchMethods().then(setMethods);
  }, []);
  const [busy, setBusy] = useState<Provider>();
  const available = (Object.keys(PROVIDER_NAME) as Provider[]).filter((provider) => methods?.[provider]);

  function retryMethods() {
    setMethods(null);
    void fetchMethods().then(setMethods);
  }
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
    <main className="grid min-h-svh place-items-center px-6 py-12 md:py-16">
      <div className="grid w-full max-w-4xl items-center gap-10 md:grid-cols-[minmax(0,24rem)_1fr] md:gap-16">
      <div className="w-full max-w-sm">
        <span className="flex items-center gap-2.5 text-primary">
          <BrandMark className="size-8" />
          <span className="font-ceremony text-title text-text">Invite Me</span>
        </span>
        <p className="mt-2 text-label text-text-muted">Personal invitations, one private link per family.</p>

        <div className="mt-8 flex justify-center md:hidden" aria-hidden>
          <InvitationCard card={preview} party={SAMPLE_PARTY} className="w-40 rounded-lg shadow-overlay" label="Design preview" />
        </div>

        <h1 className="mt-10 text-display">{design ? "Sign in to start your invitation" : "Sign in"}</h1>
        <p className="mt-3 text-pretty text-body text-text-muted">
          {design ? `${PRESETS[design].name} is ready for your names. ` : ""}Use your Google or GitHub account. We never see your password.
        </p>

        <div className="mt-8 grid gap-3">
          {methods === null ? (
            <div role="status" aria-busy="true" aria-label="Checking sign-in options">
              <Skeleton className="h-12 w-full rounded-md" />
            </div>
          ) : null}
          {available.map((provider, index) => (
            <Button
              key={provider}
              variant={index === 0 ? "primary" : "secondary"}
              size="lg"
              className="w-full"
              disabled={busy !== undefined && busy !== provider}
              loading={busy === provider}
              icon={
                provider === "google" ? <GoogleMark aria-hidden className="size-5" /> : <GitHubMark aria-hidden className="size-5" />
              }
              onClick={() => void signIn(provider)}
            >
              {busy === provider ? "Opening…" : `Continue with ${PROVIDER_NAME[provider]}`}
            </Button>
          ))}
        </div>

        {methods && available.length === 0 ? (
          <EmptyState
            className="mt-2"
            icon={TriangleAlert}
            title="Sign-in isn't available"
            description="We could not find a sign-in method on this server. Please try again in a moment."
            action={
              <Button variant="secondary" onClick={retryMethods}>
                Try again
              </Button>
            }
          />
        ) : null}
      </div>

      <div className="hidden justify-self-center md:block" aria-hidden>
        <InvitationCard card={preview} party={SAMPLE_PARTY} className="w-60 rounded-lg shadow-overlay lg:w-72" label="Design preview" />
      </div>
      </div>
    </main>
  );
}

function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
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
