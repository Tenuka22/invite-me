import { OFFERED, type PresetId, occasionOf, presetsFor } from "@invite-me/api/invites/card";
import { Button, DatePicker, Field, Input, SegmentedControl, buttonStyles } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { cn } from "@invite-me/ui/lib/utils";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { Link2, Maximize2, Monitor, RotateCcw, Smartphone } from "lucide-react";
import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { z } from "zod";

import { BackLink } from "@/components/back-link";
import { HostShell } from "@/components/host-shell";
import { startPath } from "@/components/new-invitation-dialog";
import { InvitationThumb } from "@/components/invitation-thumb";
import { breadcrumbs, ogImage, pageHead } from "@/lib/seo";
import { titleCase } from "@/components/invitation-card";
import { LiveDesign, type Screen } from "@/components/live-design";
import { PublicPageSkeleton } from "@/components/skeletons";
import { designsMemory } from "@/lib/designs-memory";
import { LAID_OVER } from "@/lib/layout";
import { loadVisitor, useVisitor } from "@/lib/visitor";
import { PRESETS } from "@/presets";
import { ArtCredit } from "@/presets/art-credit";
import type { Look } from "@/presets/look";
import { LookPicker } from "@/presets/look-picker";
import { type TriedWords, sampleCard, triedCard, triedWords } from "@/presets/sample";
import { SWATCHES, fieldFor } from "@/presets/thumbs";

/** One design, working, with its colours to try. Open to everyone. */
export const Route = createFileRoute("/designs/$preset")({
  // The colours, names and date being tried, so a link opens the design just as it was left.
  validateSearch: triedWords.extend({ look: z.record(z.string(), z.string()).optional().catch(undefined) }),
  beforeLoad: ({ params }) => {
    if (!(OFFERED as readonly string[]).includes(params.preset)) throw notFound();
    return loadVisitor();
  },
  head: ({ params }) => {
    const preset = PRESETS[params.preset as PresetId];
    // An unknown design is a 404 and gets no share tags.
    if (!preset) return {};
    const head = pageHead({
      title: `${preset.name} ${occasionOf({ preset: params.preset as PresetId })} invitation design · Invite Me`,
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

/** The shell and its bar stay put; the design below remounts, so its colours never carry over to the next. */
function DesignRoute() {
  const id = Route.useParams().preset as PresetId;
  const { signedIn } = useVisitor(Route.useRouteContext());
  return (
    <HostShell signedIn={signedIn}>
      <DesignPage key={id} id={id} signedIn={signedIn} />
    </HostShell>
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
const neighbour = (id: PresetId, step: number) => {
  const same = presetsFor(occasionOf({ preset: id }));
  return same[(same.indexOf(id) + step + same.length * 2) % same.length]!;
};

/** The design works on a stage in its own colour, across the whole window, with every control on one line under it. */
function DesignPage({ id, signedIn }: { id: PresetId; signedIn: boolean }) {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [look, setLook] = useState<Look>(search.look ?? {});
  /** As typed. The card gets what is left of it once it is tidied. */
  const [typed, setTyped] = useState({ name1: search.name1 ?? "", name2: search.name2 ?? "", date: search.date ?? "" });
  const words = useMemo((): TriedWords => triedWords.parse(typed), [typed]);
  const wedding = occasionOf({ preset: id }) === "wedding";
  // Going back to the list lands on this design, in these colours.
  useEffect(() => designsMemory.remember(id, look), [id, look]);
  // The address follows, a moment after the last key: browsers refuse one that changes with every letter.
  // Without a page change of its own, which would cut short the glide of the card that opened this page.
  useEffect(() => {
    const timer = setTimeout(() => void navigate({ search: { ...words, look: Object.keys(look).length ? look : undefined }, replace: true, resetScroll: false, viewTransition: false }), 350);
    return () => clearTimeout(timer);
  }, [words, look, navigate]);
  const [screen, setScreen] = useState<Screen>("phone");
  const [run, setRun] = useState(0);
  const card = useMemo(() => triedCard(id, look, words), [id, look, words]);
  const { name, blurb, lookOptions, maker, supports } = PRESETS[id];
  const sample = sampleCard(id);
  const written = !supports || supports(card);
  async function copyLink() {
    const url = new URL(window.location.pathname, window.location.origin);
    for (const [key, value] of Object.entries(words)) if (value) url.searchParams.set(key, value);
    if (Object.keys(look).length) url.searchParams.set("look", JSON.stringify(look));
    try {
      await navigator.clipboard.writeText(url.href);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link", { description: "Copy it from the address bar instead." });
    }
  }
  const phone = screen === "phone";
  return (
    <>
      <div
        className="flood grid justify-items-center gap-5 pb-32 pt-3 transition-[--field] duration-700 md:pb-36 [--gap:clamp(1.5rem,3.5vw,4rem)] [--side:min(17vw,13.5rem)] [--tall:clamp(26rem,calc(100svh-21rem),46rem)] max-lg:[--tall:clamp(26rem,calc(100svh-14rem),46rem)]"
        style={{ "--field": fieldFor(id, look) } as CSSProperties}
      >
        <div className="justify-self-start">
          <BackLink to="/designs" label="All designs" />
        </div>
        <div className="relative" style={{ width: phone ? "calc(var(--tall) / 2)" : "min(calc(100vw - 2 * var(--gutter)), calc(var(--tall) * 1.6))" }}>
          <LiveDesign card={card} name={name} screen={screen} run={run} morph={`design-${id}`} className="shadow-overlay" />
          {/* With only a few designs, the far pair would repeat the near one. */}
          {NEIGHBOURS.filter(({ step }) => Math.abs(step) === 1 || presetsFor(occasionOf({ preset: id })).length >= 5).map(({ step, place, tall }) => {
            const other = neighbour(id, step);
            return (
              <Link
                key={step}
                to="/designs/$preset"
                params={{ preset: other }}
                search={words}
                resetScroll={false}
                aria-label={`Try ${PRESETS[other].name}`}
                className={cn("group absolute top-1/2 w-(--side) -translate-y-1/2 transition-transform duration-(--duration-slow) hover:-translate-y-[53%] max-md:hidden", place, tall)}
              >
                <InvitationThumb card={triedCard(other, {}, occasionOf({ preset: other }) === "wedding" && PRESETS[other].supports?.(card) === false ? {} : words)} size="lg" className="w-full" />
              </Link>
            );
          })}
        </div>
      </div>

      <div className={cn(LAID_OVER, "grid gap-x-12 gap-y-8 rounded-xl bg-surface px-5 py-7 shadow-rest md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start")}>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <h1 className="text-balance font-ceremony text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] tracking-[-0.015em]">{name}</h1>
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
              <Link to="/invitations/new" search={{ preset: id, look }} className={buttonStyles({ size: "lg" })}>
                Use this design
              </Link>
            ) : (
              <Link to="/login" search={{ next: startPath({ preset: id, look }) }} className={buttonStyles({ size: "lg" })}>
                Use this design
              </Link>
            )}
            <Link to="/preview/$preset" params={{ preset: id }} search={{ ...words, look }} target="_blank" className={buttonStyles({ variant: "secondary", size: "lg" })}>
              <Maximize2 className="size-5" strokeWidth={1.75} aria-hidden /> Full screen
            </Link>
          </div>
          <ArtCredit preset={id} className="max-w-[60ch] text-pretty text-label text-text-muted" />
        </div>
        <div className="grid gap-6">
        <form className="grid gap-4" onSubmit={(event) => event.preventDefault()}>
          <h2 className="font-ceremony text-title leading-tight">See it with your names</h2>
          <div className={cn("grid gap-3", wedding && "sm:grid-cols-2")}>
            <Field label={wedding ? "Bride" : "Name"}>
              <Input value={typed.name1} maxLength={40} placeholder={titleCase(sample.name1)} autoComplete="off" onChange={(e) => setTyped({ ...typed, name1: e.target.value })} />
            </Field>
            {wedding ? (
              <Field label="Groom">
                <Input value={typed.name2} maxLength={40} placeholder={titleCase(sample.name2)} autoComplete="off" onChange={(e) => setTyped({ ...typed, name2: e.target.value })} />
              </Field>
            ) : null}
          </div>
          <DatePicker label="Date" value={typed.date} onChange={(date) => setTyped({ ...typed, date })} />
          {written ? null : <p role="status" className="text-label text-text-muted">{name} has no letters for these names. Try them in English.</p>}
          <Button variant="secondary" className="justify-self-start" icon={<Link2 className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => void copyLink()}>
            Copy link to this look
          </Button>
        </form>
        {lookOptions.length ? <LookPicker options={lookOptions} look={look} onChange={setLook} swatches={SWATCHES[id]} className="lg:gap-4" /> : <p className="text-label text-text-muted">{name} comes in this one set of colours.</p>}
        <div className="grid gap-2">
          <SegmentedControl aria-label="Screen to preview on" value={screen} onValueChange={(value) => setScreen(value as Screen)} options={SCREENS} />
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            className="group inline-flex min-h-11 items-center gap-2 justify-self-start rounded-md px-2 text-label font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
          >
            <RotateCcw className="size-4 transition-transform duration-(--duration-slow) group-active:-rotate-180" strokeWidth={2} aria-hidden /> Play again
          </button>
          <p className="px-2 text-label text-text-muted">Only a preview. Nothing is sent or saved.</p>
        </div>
        </div>
      </div>
    </>
  );
}
