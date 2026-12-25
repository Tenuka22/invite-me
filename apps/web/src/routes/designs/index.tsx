import type { PresetId } from "@invite-me/api/invites/card";
import { buttonStyles } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useState } from "react";

import { DesignSwatches, colourOption } from "@/components/design-swatches";
import { HostShell } from "@/components/host-shell";
import { InvitationThumb } from "@/components/invitation-thumb";
import { popularDesignsQuery } from "@/lib/popular-designs";
import { PublicPageSkeleton } from "@/components/skeletons";
import { Tilt } from "@/components/tilt";
import { breadcrumbs, pageHead } from "@/lib/seo";
import { loadVisitor, useVisitor } from "@/lib/visitor";
import { PRESETS } from "@/presets";
import type { Look } from "@/presets/look";
import { sampleCard } from "@/presets/sample";
import { fieldFor } from "@/presets/thumbs";

/** Every design, open to everyone, the most chosen first. */
export const Route = createFileRoute("/designs/")({
  head: () =>
    pageHead({
      title: "Wedding invitation designs for Sri Lanka · Invite Me",
      description: "Try thirteen wedding invitation designs, from Kandyan jewellery to a lotus lake, exactly as your guests will see them. Free, with WhatsApp RSVP.",
      path: "/designs",
      image: "designs",
      jsonLd: { "@context": "https://schema.org", "@graph": [breadcrumbs([{ name: "Home", path: "/" }, { name: "Designs", path: "/designs" }])] },
    }),
  beforeLoad: loadVisitor,
  loader: ({ context }) => context.queryClient.ensureQueryData(popularDesignsQuery),
  component: DesignsPage,
  pendingComponent: PublicPageSkeleton,
});

const SPRING = { type: "spring", stiffness: 140, damping: 18 } as const;
const WRAP = "mx-auto w-full max-w-[92rem] px-(--gutter)";

function DesignsPage() {
  const { signedIn } = useVisitor(Route.useRouteContext());
  const { data } = useSuspenseQuery(popularDesignsQuery);
  const [first, ...rest] = data.order;
  return (
    <HostShell signedIn={signedIn} bleed>
      <FirstDesign id={first!} chosen={data.top === first} total={data.order.length} />
      {/* The cards tilt in; clip that so a phone never scrolls sideways. */}
      <ul className={cn(WRAP, "grid grid-cols-2 gap-x-4 gap-y-12 overflow-x-clip pt-14 md:gap-x-8 md:pt-20 lg:grid-cols-4", signedIn ? "pb-24 max-md:pb-[calc(7rem+env(safe-area-inset-bottom))]" : "pb-24")}>
        {rest.map((id, i) => (
          <DesignTile key={id} id={id} column={i % 4} />
        ))}
      </ul>
    </HostShell>
  );
}

/** The lead design on its own colour: fanned out in all its colours, which can be tried here. */
function FirstDesign({ id, chosen, total }: { id: PresetId; chosen: boolean; total: number }) {
  const [look, setLook] = useState<Look>({});
  const option = colourOption(id);
  const picked = option ? (look[option.key] ?? option.default) : "";
  // The picked colour lies on top, the others are fanned behind it.
  const behind = option ? option.choices.map((c) => c.value).filter((value) => value !== picked).slice(0, 3) : [];
  return (
    <section aria-labelledby="designs-title" className="relative overflow-hidden bg-young">
      <div aria-hidden className="absolute inset-y-0 right-0 w-full transition-colors duration-700 max-lg:top-auto max-lg:h-[19rem] lg:w-[56%]" style={{ backgroundColor: fieldFor(id, look) }} />
      <div className={cn(WRAP, "relative grid gap-10 pt-[calc(var(--header-h)+1.5rem)] lg:min-h-[min(46rem,100svh)] lg:grid-cols-[44fr_56fr] lg:gap-0 lg:pt-(--header-h)")}>
        <div className="flex flex-col justify-between gap-10 lg:py-12 lg:pr-12">
          <div>
            <h1 id="designs-title" className="font-ceremony text-[clamp(2.25rem,4.4vw,3.5rem)] leading-[1.05] tracking-[-0.02em]">
              Designs
            </h1>
            <p className="mt-5 max-w-[34ch] text-pretty text-lead font-semibold">Open any of the {total} and try it the way your guests will. Press a colour to see it change.</p>
          </div>
          <div className="grid justify-items-start gap-3 border-t border-border pt-5">
            {chosen ? <p className="font-bold">Most chosen</p> : null}
            <h2 className="font-ceremony text-display-lg leading-none">{PRESETS[id].name}</h2>
            <p className="max-w-[42ch] text-pretty text-lead">{PRESETS[id].blurb}</p>
            <p className="text-body font-semibold">
              Designed by {PRESETS[id].maker.name}
              {PRESETS[id].maker.handle ? ` (${PRESETS[id].maker.handle})` : ""}
            </p>
            <DesignSwatches id={id} look={look} onChange={setLook} className="[--background:var(--young)]" />
            <Link to="/designs/$preset" params={{ preset: id }} search={{ look }} className={buttonStyles({ size: "lg" })}>
              Try this design
            </Link>
          </div>
        </div>
        <div className="relative mx-auto grid w-full place-items-center pb-12 lg:py-10">
          <div className="relative w-[min(46vw,17rem)] lg:w-[min(20vw,19rem,36svh)]">
            {behind.map((value, i) => {
              const turn = [-9, 9, 18][i]!;
              return (
                <motion.div
                  key={value}
                  aria-hidden
                  className="absolute inset-0 origin-[50%_130%]"
                  initial={{ rotate: 0 }}
                  animate={{ rotate: turn, scale: 0.94 }}
                  transition={{ ...SPRING, delay: 0.1 + i * 0.06 }}
                  style={{ zIndex: -Math.abs(turn) + 20 }}
                >
                  <InvitationThumb card={sampleCard(id, { ...look, [option!.key]: value })} size="lg" className="w-full" />
                </motion.div>
              );
            })}
            <Link to="/designs/$preset" params={{ preset: id }} search={{ look }} aria-label={`Try ${PRESETS[id].name}`} className="group relative z-20 block" style={{ viewTransitionName: `design-${id}` }}>
              <Tilt>
                <InvitationThumb card={sampleCard(id, look)} size="lg" className="w-full" />
              </Tilt>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function DesignTile({ id, column }: { id: PresetId; column: number }) {
  const [look, setLook] = useState<Look>({});
  return (
    <motion.li
      data-tilt-area
      className="group relative grid content-start gap-5"
      initial={{ y: 60, rotate: (column - 1.5) * 4 }}
      whileInView={{ y: 0, rotate: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ ...SPRING, delay: column * 0.05 }}
    >
      <div style={{ viewTransitionName: `design-${id}` }}>
        <Tilt>
          <InvitationThumb card={sampleCard(id, look)} size="lg" className="w-full" />
        </Tilt>
      </div>
      <div className="grid gap-1">
        <h2 className="font-ceremony text-heading leading-tight">
          <Link to="/designs/$preset" params={{ preset: id }} search={{ look }} className="after:absolute after:inset-0">
            {PRESETS[id].name}
          </Link>
        </h2>
        <p className="text-pretty text-label text-text-muted md:text-body">{PRESETS[id].blurb}</p>
        <p className="text-label font-semibold">
          By {PRESETS[id].maker.name}
          {PRESETS[id].maker.handle ? ` (${PRESETS[id].maker.handle})` : ""}
        </p>
        <DesignSwatches id={id} look={look} onChange={setLook} />
      </div>
    </motion.li>
  );
}
