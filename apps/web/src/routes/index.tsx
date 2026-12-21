import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { HostShell } from "@/components/host-shell";
import { HomeHero, HostHome } from "@/components/home-sections";
import { GuestExperience, GuestListSample, HowItWorks, PrintingSample, SiteFooter, StartBand, StatBlocks, Intro } from "@/components/landing-sections";
import { PageSkeleton } from "@/components/skeletons";
import { getUser } from "@/functions/get-user";
import { getSession } from "@/lib/auth-client";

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

  return (
    <HostShell signedIn={signedIn} bleed={!signedIn}>
      {signedIn ? (
        <HostHome name={name} />
      ) : (
        <>
          <HomeHero />
          <Intro />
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
