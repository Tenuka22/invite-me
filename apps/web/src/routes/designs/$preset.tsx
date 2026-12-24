import { PRESETS as PRESET_IDS, type PresetId } from "@invite-me/api/invites/card";
import { Button, buttonStyles, SegmentedControl } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { Maximize2, Monitor, RotateCcw, Smartphone } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { HostShell } from "@/components/host-shell";
import { useCreateInvitation } from "@/components/invitation-tile";
import { LiveDesign, type Screen } from "@/components/live-design";
import { PublicPageSkeleton } from "@/components/skeletons";
import { loadVisitor, useVisitor } from "@/lib/visitor";
import { PRESETS } from "@/presets";
import { ArtCredit } from "@/presets/art-credit";
import type { Look } from "@/presets/look";
import { LookPicker } from "@/presets/look-picker";
import { sampleCard } from "@/presets/sample";
import { SWATCHES } from "@/presets/thumbs";

/** One design, working, with its colours to try. Open to everyone. */
export const Route = createFileRoute("/designs/$preset")({
  beforeLoad: ({ params }) => {
    if (!(PRESET_IDS as readonly string[]).includes(params.preset)) throw notFound();
    return loadVisitor();
  },
  head: ({ params }) => ({ meta: [{ title: `${PRESETS[params.preset as PresetId]?.name ?? "Design"} · Invite Me` }] }),
  component: DesignRoute,
  pendingComponent: PublicPageSkeleton,
});

/** The shell and the switcher stay put; the design below remounts, so its colours never carry over to the next. */
function DesignRoute() {
  const id = Route.useParams().preset as PresetId;
  const { signedIn } = useVisitor(Route.useRouteContext());
  return (
    <HostShell signedIn={signedIn}>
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
    <nav aria-label="Designs" className="-mx-(--gutter) border-b border-border">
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

/** The preview stands in the middle, as tall as the window allows, with its switches beside it so a change is seen at once. */
function DesignPage({ id, signedIn }: { id: PresetId; signedIn: boolean }) {
  const [look, setLook] = useState<Look>({});
  const [screen, setScreen] = useState<Screen>("phone");
  const [run, setRun] = useState(0);
  const card = useMemo(() => sampleCard(id, look), [id, look]);
  const { name, blurb, lookOptions } = PRESETS[id];
  const phone = screen === "phone";
  return (
    <div
      className={cn(
        "mt-6 grid min-w-0 grid-cols-[minmax(0,1fr)] justify-items-center gap-8 lg:items-center lg:gap-x-12",
        phone ? "lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]" : "lg:grid-cols-2",
      )}
    >
      <div className={cn("grid w-full max-w-sm justify-items-center gap-6 text-center lg:justify-self-end", phone ? "" : "lg:order-2")}>
        <div className="grid gap-3">
          <h1 className="text-balance font-ceremony text-[clamp(2.5rem,4.4vw,4rem)] leading-[0.92] tracking-[-0.015em]">{name}</h1>
          <p className="text-pretty text-lead text-text">{blurb}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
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
      </div>

      <div className={cn("grid justify-items-center gap-3", phone ? "" : "w-full lg:order-1 lg:col-span-2")}>
        <div className={phone ? "w-[min(calc(100vw-2*var(--gutter)),calc((100svh-15rem)/2),24rem)] min-w-64" : "w-[min(100%,calc((100svh-15rem)*1.6))]"} style={{ viewTransitionName: `design-${id}` }}>
          <LiveDesign card={card} name={name} screen={screen} run={run} className="shadow-overlay" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3">
          <p className="text-center text-label text-text-muted">Sample names. Nothing is sent.</p>
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            className="group inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-label font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
          >
            <RotateCcw className="size-4 transition-transform duration-(--duration-slow) group-active:-rotate-180" strokeWidth={2} aria-hidden /> Play again
          </button>
        </div>
      </div>

      <div className={cn("grid w-full max-w-sm gap-6 lg:justify-self-start", phone ? "" : "lg:order-3")}>
        <LookPicker options={lookOptions} look={look} onChange={setLook} swatches={SWATCHES[id]} />
        <div className="border-t border-border pt-6">
          <SegmentedControl aria-label="Screen to preview on" value={screen} onValueChange={(value) => setScreen(value as Screen)} options={SCREENS} />
        </div>
        <ArtCredit preset={id} className="text-pretty text-label text-text-muted" />
      </div>
    </div>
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
