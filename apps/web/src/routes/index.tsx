import { createFileRoute } from "@tanstack/react-router";

import { HostShell } from "@/components/host-shell";
import { HostHome } from "@/components/home-sections";
import { Betel, Designs, GuestExperience, Questions, HomeHero, PrintSection, ReplyDemo, SiteFooter, StartBand } from "@/components/landing-sections";
import { PageSkeleton } from "@/components/skeletons";
import { HOME_DESCRIPTION, HOME_JSON_LD, HOME_TITLE, pageHead } from "@/lib/seo";
import { loadVisitor, useVisitor } from "@/lib/visitor";

export const Route = createFileRoute("/")({
  head: () => pageHead({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/", jsonLd: HOME_JSON_LD }),
  component: HomePage,
  // What this page draws depends on who is asking.
  headers: () => ({ "Cache-Control": "private, no-store" }),
  pendingComponent: () => (
    <HostShell>
      <PageSkeleton />
    </HostShell>
  ),
  // Server-rendered: the page paints with its content. Only "Use this design" needs an account.
  beforeLoad: loadVisitor,
});

/** Home is the showroom for visitors and the host's starting point once signed in. */
function HomePage() {
  const { signedIn, name, checking } = useVisitor(Route.useRouteContext());

  return (
    <HostShell signedIn={signedIn} bleed={!signedIn}>
      {checking ? (
        <PageSkeleton />
      ) : signedIn ? (
        <HostHome name={name} />
      ) : (
        <>
          <HomeHero />
          <Betel />
          <Designs />
          <ReplyDemo />
          <GuestExperience />
          <PrintSection />
          <Questions />
          <StartBand />
          <SiteFooter />
        </>
      )}
    </HostShell>
  );
}
