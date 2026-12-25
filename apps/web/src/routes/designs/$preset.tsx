import { PRESETS as PRESET_IDS, type PresetId } from "@invite-me/api/invites/card";
import { Button, buttonStyles, SegmentedControl } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { Maximize2, Monitor, RotateCcw, Smartphone } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";

import { HostShell } from "@/components/host-shell";
import { useCreateInvitation } from "@/components/invitation-tile";
import { InvitationThumb } from "@/components/invitation-thumb";
import { breadcrumbs, ogImage, pageHead } from "@/lib/seo";
import { LiveDesign, type Screen } from "@/components/live-design";
import { PublicPageSkeleton } from "@/components/skeletons";
import { loadVisitor, useVisitor } from "@/lib/visitor";
import { PRESETS } from "@/presets";
import { ArtCredit } from "@/presets/art-credit";
import type { Look } from "@/presets/look";
import { LookPicker } from "@/presets/look-picker";
import { sampleCard } from "@/presets/sample";
import { SWATCHES, fieldFor } from "@/presets/thumbs";

/** One design, working, with its colours to try. Open to everyone. */
export const Route = createFileRoute("/designs/$preset")({
  // The colours picked in the gallery, so the design opens in them.
  validateSearch: z.object({ look: z.record(z.string(), z.string()).optional().catch(undefined) }),
  beforeLoad: ({ params }) => {
    if (!(PRESET_IDS as readonly string[]).includes(params.preset)) throw notFound();
    return loadVisitor();
  },
  head: ({ params }) => {
    const preset = PRESETS[params.preset as PresetId];
    // An unknown design is a 404 and gets no share tags.
    if (!preset) return {};
    const head = pageHead({
      title: `${preset.name} wedding invitation design · Invite Me`,
      description: `${preset.blurb} Try it free, then send it to every family on WhatsApp.`,
      path: `/designs/${params.preset}`,
      image: params.preset,
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "CreativeWork", name: preset.name, description: preset.blurb, image: ogImage(params.preset), creator: { "@type": "Person", name: preset.maker.name, url: preset.maker.url } },
          breadcrumbs([{ name: "Home", path: "/" }, { name: "Designs", path: "/designs" }, { name: preset.name, path: `/designs/${params.preset}` }]),
        ],
      },
    });
    return { ...head, meta: [...head.meta, { name: "author", content: preset.maker.name }] };
  },
  component: DesignRoute,
  pendingComponent: PublicPageSkeleton,
});

/** The shell and the switcher stay put; the design below remounts, so its colours never carry over to the next. */
function DesignRoute() {
  const id = Route.useParams().preset as PresetId;
  const { signedIn } = useVisitor(Route.useRouteContext());
  return (
    <HostShell signedIn={signedIn} bleed>
      <DesignSwitcher id={id} />
      <DesignPage key={id} id={id} signedIn={signedIn} />
    </HostShell>
  );
}

/** Every design by name, one press apart. Scrolls sideways when they do not fit, with the open one in view. */
function DesignSwitcher({ id }: { id: PresetId }) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = list.current;
    const open = el?.querySelector<HTMLElement>("[aria-current]");
    if (el && open) el.scrollTo({ left: open.offsetLeft - (el.clientWidth - open.offsetWidth) / 2, behavior: "smooth" });
  }, [id]);
  return (
    <nav aria-label="Designs" className="pt-[calc(var(--header-h)-0.25rem)]">
      <ul ref={list} className="relative flex overflow-x-auto px-(--gutter) [scrollbar-width:none]">
        {PRESET_IDS.map((other) => (
          <li key={other} className="shrink-0 first:ml-auto last:mr-auto">
            <Link
              to="/designs/$preset"
              params={{ preset: other }}
              resetScroll={false}
              aria-current={other === id ? "page" : undefined}
              className="inline-flex min-h-12 items-center border-b-[3px] border-transparent px-4 font-medium text-text-muted transition-colors duration-(--duration-fast) hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring aria-[current]:border-text aria-[current]:font-bold aria-[current]:text-text"
            >
              {PRESETS[other].name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const SCREENS = [
  { value: "phone", label: "Phone", icon: <Smartphone className="size-5" strokeWidth={1.75} aria-hidden /> },
  { value: "computer", label: "Computer", icon: <Monitor className="size-5" strokeWidth={1.75} aria-hidden /> },
];

/** The next designs stand either side of the one being tried, so the stage is never empty and the next is one press away. */
const NEIGHBOURS = [
  { step: -2, place: "right-full mr-[calc(var(--gap)*2+var(--side))]", tall: "max-xl:hidden" },
  { step: -1, place: "right-full mr-(--gap)", tall: "" },
  { step: 1, place: "left-full ml-(--gap)", tall: "" },
  { step: 2, place: "left-full ml-[calc(var(--gap)*2+var(--side))]", tall: "max-xl:hidden" },
];
const neighbour = (id: PresetId, step: number) => PRESET_IDS[(PRESET_IDS.indexOf(id) + step + PRESET_IDS.length) % PRESET_IDS.length]!;

/** The design works on a stage in its own colour, across the whole window, with every control on one line under it. */
function DesignPage({ id, signedIn }: { id: PresetId; signedIn: boolean }) {
  const [look, setLook] = useState<Look>(Route.useSearch().look ?? {});
  const [screen, setScreen] = useState<Screen>("phone");
  const [run, setRun] = useState(0);
  const card = useMemo(() => sampleCard(id, look), [id, look]);
  const { name, blurb, lookOptions, maker } = PRESETS[id];
  const phone = screen === "phone";
  return (
    <>
      <div
        className="relative grid place-items-center overflow-hidden px-(--gutter) py-8 transition-colors duration-700 [--gap:clamp(1.5rem,3.5vw,4rem)] [--side:min(17vw,13.5rem)] [--tall:clamp(26rem,calc(100svh-21rem),46rem)] max-lg:[--tall:clamp(26rem,calc(100svh-14rem),46rem)]"
        style={{ backgroundColor: fieldFor(id, look) }}
      >
        <div className="relative" style={{ width: phone ? "calc(var(--tall) / 2)" : "min(calc(100vw - 2 * var(--gutter)), calc(var(--tall) * 1.6))", viewTransitionName: `design-${id}` }}>
          <LiveDesign card={card} name={name} screen={screen} run={run} className="shadow-overlay" />
          {NEIGHBOURS.map(({ step, place, tall }) => {
            const other = neighbour(id, step);
            return (
              <Link
                key={step}
                to="/designs/$preset"
                params={{ preset: other }}
                resetScroll={false}
                aria-label={`Try ${PRESETS[other].name}`}
                className={cn("group absolute top-1/2 w-(--side) -translate-y-1/2 transition-transform duration-(--duration-slow) hover:-translate-y-[53%] max-md:hidden", place, tall)}
              >
                <InvitationThumb card={sampleCard(other)} size="lg" className="w-full" />
              </Link>
            );
          })}
        </div>
      </div>

      <div className={cn("mx-auto grid w-full max-w-[92rem] gap-x-12 gap-y-8 px-(--gutter) pt-7 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-start", signedIn ? "pb-16 max-md:pb-[calc(6rem+env(safe-area-inset-bottom))]" : "pb-16")}>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <h1 className="text-balance font-ceremony text-[clamp(2.25rem,3.6vw,3.25rem)] leading-[0.92] tracking-[-0.015em]">{name}</h1>
            <p className="max-w-[46ch] text-pretty text-lead text-text-muted">{blurb}</p>
            <p className="text-body font-semibold">
              Designed by{" "}
              <a href={maker.url} target="_blank" rel="noopener" className="underline underline-offset-4">
                {maker.handle ? `${maker.name} (${maker.handle})` : maker.name}
              </a>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {signedIn ? (
              <UseDesign id={id} look={look} />
            ) : (
              <Link to="/login" search={{ next: `/invitations/new?${new URLSearchParams({ preset: id, look: JSON.stringify(look) })}` }} className={buttonStyles({ size: "lg" })}>
                Use this design
              </Link>
            )}
            <Link to="/preview/$preset" params={{ preset: id }} search={{ look }} target="_blank" className={buttonStyles({ variant: "secondary", size: "lg" })}>
              <Maximize2 className="size-5" strokeWidth={1.75} aria-hidden /> Full screen
            </Link>
          </div>
          <ArtCredit preset={id} className="max-w-[60ch] text-pretty text-label text-text-muted" />
        </div>
        {lookOptions.length ? <LookPicker options={lookOptions} look={look} onChange={setLook} swatches={SWATCHES[id]} className="lg:max-w-md lg:gap-4" /> : null}
        <div className="grid gap-2 lg:w-64">
          <SegmentedControl aria-label="Screen to preview on" value={screen} onValueChange={(value) => setScreen(value as Screen)} options={SCREENS} />
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            className="group inline-flex min-h-11 items-center gap-2 justify-self-start rounded-md px-2 text-label font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
          >
            <RotateCcw className="size-4 transition-transform duration-(--duration-slow) group-active:-rotate-180" strokeWidth={2} aria-hidden /> Play again
          </button>
          <p className="px-2 text-label text-text-muted">Sample names. Nothing is sent.</p>
        </div>
      </div>
    </>
  );
}

/** Starts an invitation in the look on screen. Only for signed-in hosts. */
function UseDesign({ id, look }: { id: PresetId; look: Look }) {
  const create = useCreateInvitation();
  return (
    <Button size="lg" loading={create.isPending} onClick={() => create.mutate({ preset: id, look })}>
      Use this design
    </Button>
  );
}
