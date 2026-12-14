import type { PresetId } from "@invite-me/api/invites/card";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { HostShell } from "@/components/host-shell";
import { InvitationCard } from "@/components/invitation-card";
import { HomeHero, QuickActions, ResumeInvitation, UpcomingEvents } from "@/components/home-sections";
import { GuestExperience, GuestListSample, HowItWorks, PrintingSample, StartBand } from "@/components/landing-sections";
import { PageSkeleton } from "@/components/skeletons";
import { PageHeader, buttonStyles } from "@invite-me/ui/components";
import { getSession } from "@/lib/auth-client";
import { PRESETS } from "@/presets";
import { SAMPLE_PARTY, sampleCard } from "@/presets/sample";

export const Route = createFileRoute("/")({
  component: HomePage,
  pendingComponent: () => (
    <HostShell>
      <PageSkeleton />
    </HostShell>
  ),
  ssr: false,
  // Public page: anyone can look at every design. Only "Use this design" needs an account.
  beforeLoad: async () => {
    let name: string | null = null;
    let signedIn = false;
    try {
      const session = (await getSession()).data;
      signedIn = Boolean(session);
      name = session?.user.name?.trim().split(/\s+/)[0] || null;
    } catch {
      // The account service is unreachable: browse as a visitor.
    }
    return { signedIn, name };
  },
});

const IDS = Object.keys(PRESETS) as PresetId[];


/** Home is the showroom for visitors and the host's starting point once signed in. */
function HomePage() {
  const { signedIn, name } = Route.useRouteContext();
  const designs = useMemo(() => IDS.map((id) => ({ id, card: sampleCard(id) })), []);

  return (
    <HostShell signedIn={signedIn}>
      {signedIn ? (
        <>
          <PageHeader title={name ? `Welcome back, ${name}` : "Welcome back"} className="mb-8" />
          <div className="grid gap-10">
            <ResumeInvitation />
            <UpcomingEvents />
            <QuickActions />
          </div>
        </>
      ) : (
        <div className="grid gap-16 md:gap-24">
          <HomeHero />
          <HowItWorks />
          <section id="designs" aria-labelledby="designs-title" className="grid scroll-mt-[calc(var(--header-h)+1rem)] gap-2">
            <h2 id="designs-title" className="border-b border-border pb-3 text-title">
              Four designs to choose from
            </h2>
            <ul className="divide-y divide-border">
              {designs.map(({ id, card }) => (
                <li key={id} className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-4 py-5 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:gap-6">
                  <div className="w-20 shrink-0 overflow-hidden rounded-md sm:w-28">
                    <InvitationCard card={card} party={SAMPLE_PARTY} className="rounded-md" label={`${PRESETS[id].name} preview`} />
                  </div>
                  <div className="grid min-w-0 gap-1">
                    <h3 className="text-title">{PRESETS[id].name}</h3>
                    <p className="max-w-[60ch] text-pretty text-label text-text-muted sm:text-body">{PRESETS[id].blurb}</p>
                  </div>
                  <Link to="/login" search={{ next: `/invitations/new?preset=${id}` }} className={buttonStyles({ variant: "secondary", className: "col-span-2 justify-self-start sm:col-span-1 sm:justify-self-end" })}>
                    Use this design
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <GuestExperience />
          <GuestListSample />
          <PrintingSample />
          <StartBand />
        </div>
      )}
    </HostShell>
  );
}
