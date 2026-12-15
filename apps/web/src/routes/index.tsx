import type { PresetId } from "@invite-me/api/invites/card";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { HostShell } from "@/components/host-shell";
import { HomeHero, HostHome } from "@/components/home-sections";
import { DesignGallery, GuestExperience, GuestListSample, HowItWorks, PrintingSample, SiteFooter, StartBand, StatBlocks, Ticker } from "@/components/landing-sections";
import { PageSkeleton } from "@/components/skeletons";
import { getUser } from "@/functions/get-user";
import { getSession } from "@/lib/auth-client";
import { PRESETS } from "@/presets";
import { sampleCard } from "@/presets/sample";

export const Route = createFileRoute("/")({
  component: HomePage,
  pendingComponent: () => (
    <HostShell>
      <PageSkeleton />
    </HostShell>
  ),
  // Server-rendered: the page paints with its content. Only "Use this design" needs an account.
  beforeLoad: async () => {
    let name: string | null = null;
    let signedIn = false;
    try {
      const session = await getUser();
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
  const ctx = Route.useRouteContext();
  // The session cookie belongs to the API origin. When the server render could not see it, ask from the browser and upgrade.
  const [client, setClient] = useState<{ name: string | null } | null>(null);
  useEffect(() => {
    if (ctx.signedIn) return;
    void getSession()
      .then((r: Awaited<ReturnType<typeof getSession>>) => r.data && setClient({ name: r.data.user.name?.trim().split(/\s+/)[0] || null }))
      .catch(() => undefined);
  }, [ctx.signedIn]);
  const signedIn = ctx.signedIn || client !== null;
  const name = ctx.name ?? client?.name ?? null;
  const designs = useMemo(() => IDS.map((id) => ({ id, card: sampleCard(id) })), []);

  return (
    <HostShell signedIn={signedIn} bleed={!signedIn}>
      {signedIn ? (
        <HostHome name={name} />
      ) : (
        <>
          <HomeHero />
          <Ticker />
          <DesignGallery designs={designs.map(({ id, card }) => ({ id, card, name: PRESETS[id].name, blurb: PRESETS[id].blurb }))} />
          <HowItWorks />
          <GuestExperience />
          <GuestListSample />
          <StatBlocks />
          <PrintingSample />
          <StartBand />
          <SiteFooter />
        </>
      )}
    </HostShell>
  );
}
