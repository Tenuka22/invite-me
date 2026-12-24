import { PageHeader } from "@invite-me/ui/components";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";

import { HostShell } from "@/components/host-shell";
import { InvitationThumb } from "@/components/invitation-thumb";
import { popularDesignsQuery } from "@/lib/popular-designs";
import { PublicPageSkeleton } from "@/components/skeletons";
import { Tilt } from "@/components/tilt";
import { loadVisitor, useVisitor } from "@/lib/visitor";
import { PRESETS } from "@/presets";
import { sampleCard } from "@/presets/sample";

/** Every design, open to everyone, the most chosen first. */
export const Route = createFileRoute("/designs/")({
  head: () => ({ meta: [{ title: "Designs · Invite Me" }, { name: "description", content: "Preview every wedding invitation design before you sign in." }] }),
  beforeLoad: loadVisitor,
  loader: ({ context }) => context.queryClient.ensureQueryData(popularDesignsQuery),
  component: DesignsPage,
  pendingComponent: PublicPageSkeleton,
});

function DesignsPage() {
  const { signedIn } = useVisitor(Route.useRouteContext());
  const { data } = useSuspenseQuery(popularDesignsQuery);
  return (
    <HostShell signedIn={signedIn}>
      <PageHeader title="Designs" description={signedIn ? "Open one to try it the way your guests will." : "Open one to try it the way a guest will. No account needed."} />
      {/* The cards tilt in; clip that so a phone never scrolls sideways. */}
      <ul className="-mx-(--gutter) grid grid-cols-2 overflow-x-clip px-(--gutter) gap-x-4 gap-y-10 md:gap-x-8 lg:grid-cols-4">
        {data.order.map((id, i) => (
          <motion.li
            key={id}
            data-tilt-area
            className="group relative grid content-start gap-6"
            initial={{ y: 60, rotate: ((i % 4) - 1.5) * 4 }}
            animate={{ y: 0, rotate: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 18, delay: (i % 4) * 0.05 }}
          >
            <div style={{ viewTransitionName: `design-${id}` }}>
              <Tilt>
                <InvitationThumb card={sampleCard(id)} size="lg" className="w-full" />
              </Tilt>
            </div>
            <div className="grid gap-1">
              <h2 className="font-ceremony text-heading leading-tight">
                <Link to="/designs/$preset" params={{ preset: id }} className="after:absolute after:inset-0">
                  {PRESETS[id].name}
                </Link>
              </h2>
              {data.top === id ? <p className="text-label font-bold">Most chosen</p> : null}
              <p className="text-pretty text-label text-text-muted">{PRESETS[id].blurb}</p>
            </div>
          </motion.li>
        ))}
      </ul>
    </HostShell>
  );
}
