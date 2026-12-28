import { type Occasion, type PresetId, OCCASIONS, occasionOf } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Maximize2, Play, Shuffle } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type CSSProperties, useMemo, useState } from "react";
import { z } from "zod";

import { CardStage } from "@/components/card-stage";
import { DesignSwatches, colourOption } from "@/components/design-swatches";
import { HostShell } from "@/components/host-shell";
import { OccasionScenery } from "@/components/occasion-scenery";
import { OccasionSwitch } from "@/components/occasion-switch";
import { ActionBar, ActionLabel, actionStyles } from "@/components/action-bar";
import { InvitationThumb } from "@/components/invitation-thumb";
import { LAID_OVER } from "@/lib/layout";
import { designsMemory } from "@/lib/designs-memory";
import { popularDesignsQuery } from "@/lib/popular-designs";
import { PublicPageSkeleton } from "@/components/skeletons";
import { breadcrumbs, pageHead } from "@/lib/seo";
import { loadVisitor, useVisitor } from "@/lib/visitor";
import { PRESETS } from "@/presets";
import type { Look } from "@/presets/look";
import { sampleCard } from "@/presets/sample";
import { fieldFor } from "@/presets/thumbs";

/** Every design, open to everyone, the most chosen first. */
export const Route = createFileRoute("/designs/")({
  // Which celebration is being looked at, so a link to the birthday designs opens on them.
  validateSearch: z.object({ occasion: z.enum(OCCASIONS).optional().catch(undefined) }),
  head: () =>
    pageHead({
      title: "Wedding and birthday invitation designs for Sri Lanka · Invite Me",
      description: "Try wedding and birthday invitation designs made in Sri Lanka, exactly as your guests will see them. Free, with WhatsApp RSVP.",
      path: "/designs",
      image: "designs",
      jsonLd: { "@context": "https://schema.org", "@graph": [breadcrumbs([{ name: "Home", path: "/" }, { name: "Designs", path: "/designs" }])] },
    }),
  beforeLoad: loadVisitor,
  loader: ({ context }) => context.queryClient.ensureQueryData(popularDesignsQuery),
  component: DesignsPage,
  pendingComponent: PublicPageSkeleton,
});

const TITLES: Record<Occasion, string> = { wedding: "Wedding designs", birthday: "Birthday designs" };
/** The new page comes from the side its tab is on, and the old one leaves by the other. */
const SLIDE = {
  enter: (from: number) => ({ x: `${from * 100}vw` }),
  here: { x: "0vw" },
  leave: (from: number) => ({ x: `${from * -100}vw` }),
};

function DesignsPage() {
  const { signedIn } = useVisitor(Route.useRouteContext());
  const navigate = useNavigate();
  const still = useReducedMotion();
  const occasion = Route.useSearch().occasion ?? "wedding";
  const from = occasion === "birthday" ? 1 : -1;
  return (
    <HostShell signedIn={signedIn}>
      <div className="relative">
        <div className="absolute inset-x-0 top-2 z-30 flex justify-center">
          <OccasionSwitch value={occasion} onChange={(next) => void navigate({ to: "/designs", search: next === "wedding" ? {} : { occasion: next }, replace: true, resetScroll: false, viewTransition: false })} />
        </div>
        <AnimatePresence initial={false} mode="popLayout" custom={from}>
          <motion.div key={occasion} custom={from} variants={SLIDE} initial={still ? false : "enter"} animate="here" exit={still ? undefined : "leave"} transition={{ type: "spring", stiffness: 170, damping: 26 }} className="w-full">
            <Designs occasion={occasion} />
          </motion.div>
        </AnimatePresence>
      </div>
    </HostShell>
  );
}

/** One celebration's designs. It keeps its own place and colours, so it stays as it was while it slides away. */
function Designs({ occasion }: { occasion: Occasion }) {
  const { data } = useSuspenseQuery(popularDesignsQuery);
  const navigate = useNavigate();
  const order = useMemo(() => data.order.filter((preset) => occasionOf({ preset }) === occasion), [data.order, occasion]);
  const [at, setAt] = useState(() => Math.max(0, order.findIndex((preset) => preset === designsMemory.last())));
  /** The colours tried so far, so a design keeps them when you come back to it. */
  const [looks, setLooks] = useState<Partial<Record<PresetId, Look>>>(() => ({ ...designsMemory.looks() }));
  const id = order[at] ?? order[0]!;
  const look = looks[id] ?? {};
  const { name, blurb, maker } = PRESETS[id];
  const open = (preset: PresetId) => {
    designsMemory.remember(preset, looks[preset] ?? {});
    void navigate({ to: "/designs/$preset", params: { preset }, search: { look: looks[preset] ?? {} } });
  };

  /** Another design, and one of its colours, by chance. */
  function surprise() {
    const others = order.filter((other) => other !== id);
    const next = others[Math.floor(Math.random() * others.length)]!;
    const option = colourOption(next);
    const colour = option?.choices[Math.floor(Math.random() * option.choices.length)];
    if (option && colour) setLooks((now) => ({ ...now, [next]: { ...now[next], [option.key]: colour.value } }));
    setAt(order.indexOf(next));
  }

  return (
    <>
      <section
        aria-labelledby={`designs-${occasion}`}
        className="flood grid grid-cols-[minmax(0,1fr)] gap-6 pb-28 pt-[4.5rem] transition-[--field] duration-700 md:pb-32 md:pt-20"
        style={{ "--field": fieldFor(id, look) } as CSSProperties}
      >
        <OccasionScenery occasion={occasion} />
        <h1 id={`designs-${occasion}`} className="text-balance text-center font-ceremony text-display leading-tight [animation:letter-rise_600ms_250ms_var(--ease-out)_both]">
          {TITLES[occasion]}
        </h1>
        <CardStage
          items={order.map((preset) => ({ id: preset, label: PRESETS[preset].name, card: sampleCard(preset, looks[preset]), transition: `design-${preset}` }))}
          at={at}
          onShow={setAt}
          onOpen={(index) => open(order[index]!)}
        />
        <div className="grid justify-items-center gap-4 text-center">
          <div className="grid justify-items-center gap-1">
            <p className="min-h-5 text-label font-semibold opacity-85">{data.top === id ? "Most chosen" : null}</p>
            <h2 className="font-ceremony text-display-lg leading-tight tracking-[-0.02em] md:text-[3.5rem] md:leading-none">{name}</h2>
            <p className="mt-1 min-h-[3lh] max-w-[44ch] text-pretty opacity-85 sm:min-h-[2lh]">{blurb}</p>
            <p className="text-label font-semibold">
              By {maker.name}
              {maker.handle ? ` (${maker.handle})` : ""}
            </p>
          </div>
          {/* The dots' rings follow the ink of the colour they lie on. Their row keeps its height for designs with one colouring. */}
          <div className="min-h-11">
            <DesignSwatches id={id} look={look} onChange={(next) => setLooks((now) => ({ ...now, [id]: next }))} className="mx-0 justify-center [--background:var(--field)] [--border-strong:currentColor] [--text:currentColor]" />
          </div>
          <ActionBar>
            <button type="button" onClick={surprise} className={actionStyles()}>
              <ActionLabel icon={Shuffle}>Surprise me</ActionLabel>
            </button>
            <Link to="/designs/$preset" params={{ preset: id }} search={{ look }} onClick={() => designsMemory.remember(id, look)} className={actionStyles(true)}>
              <ActionLabel icon={Play}>Try it</ActionLabel>
            </Link>
            <Link to="/preview/$preset" params={{ preset: id }} search={{ look }} target="_blank" className={actionStyles()}>
              <ActionLabel icon={Maximize2}>Full screen</ActionLabel>
            </Link>
          </ActionBar>
        </div>
      </section>

      <section aria-labelledby="all-designs" className={LAID_OVER}>
        <h2 id="all-designs" className="sr-only">
          All {order.length} designs
        </h2>
        <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          {order.map((preset, i) => (
            <DesignTile key={preset} id={preset} wide={order.length > 5 ? WIDE.has(i) : i === 0} look={looks[preset] ?? {}} onLook={(next) => setLooks((now) => ({ ...now, [preset]: next }))} />
          ))}
        </ul>
      </section>
    </>
  );
}

/** Places in the mosaic that take two columns. With fourteen designs these two fill every row, in two columns and in four. */
const WIDE = new Set([0, 9]);

/** A design as a block of its own colour, its card rising out of the lower edge. A wide one fans out its other colourings. */
function DesignTile({ id, wide, look, onLook }: { id: PresetId; wide: boolean; look: Look; onLook: (look: Look) => void }) {
  const { name, blurb } = PRESETS[id];
  const option = colourOption(id);
  const picked = option ? (look[option.key] ?? option.default) : null;
  const others = wide && option ? option.choices.map((c) => c.value).filter((value) => value !== picked).slice(0, 2) : [];
  return (
    <li
      style={{ "--field": fieldFor(id, look) } as CSSProperties}
      className={cn("on-field group relative h-64 overflow-hidden rounded-xl bg-(--field) shadow-rest transition-[--field,box-shadow] duration-700 hover:shadow-raised md:h-96", wide && "col-span-2")}
    >
      <div className={cn("relative z-1 grid content-start gap-2 p-4 md:p-6", wide && "h-full w-[46%]")}>
        <h3 className={cn("text-balance font-ceremony leading-[1.05] tracking-[-0.015em]", wide ? "text-display md:text-[2.75rem]" : "text-title md:text-heading")}>
          <Link to="/designs/$preset" params={{ preset: id }} search={{ look }} onClick={() => designsMemory.remember(id, look)} className="outline-none after:absolute after:inset-0">
            {name}
          </Link>
        </h3>
        {wide ? <p className="text-pretty text-label opacity-85 md:text-body">{blurb}</p> : null}
        <DesignSwatches id={id} look={look} onChange={onLook} className={cn("[--background:var(--field)] [--border-strong:currentColor] [--text:currentColor]", wide ? "mt-auto max-md:hidden" : "hidden md:flex")} />
      </div>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute transition-[translate,rotate] duration-(--duration-slow) ease-(--ease-out) group-hover:-translate-y-5",
          wide ? "right-[9%] top-8 w-[28%] md:right-[8%] md:top-12 md:w-[28%]" : "-right-3 top-24 w-[66%] rotate-6 group-hover:rotate-2 md:-right-4 md:top-40 md:w-[62%]",
        )}
      >
        {others.map((value, i) => (
          <span key={value} className={cn("absolute inset-0 origin-bottom transition-[rotate] duration-(--duration-slow) ease-(--ease-out)", i === 0 ? "-rotate-12 group-hover:-rotate-[16deg]" : "rotate-12 group-hover:rotate-[16deg]")}>
            <InvitationThumb card={sampleCard(id, { ...look, [option!.key]: value })} size="md" className="w-full" />
          </span>
        ))}
        <InvitationThumb card={sampleCard(id, look)} size="md" className="relative w-full" />
      </div>
      {/* The link covers the block, so its focus ring goes round the block. */}
      <span aria-hidden className="pointer-events-none absolute inset-1.5 rounded-lg outline-2 outline-current [li:not(:has(h3_a:focus-visible))>&]:hidden" />
    </li>
  );
}
