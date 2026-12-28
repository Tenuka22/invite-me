import { type PresetId, PRESETS as PRESET_IDS, occasionOf } from "@invite-me/api/invites/card";
import { Button, PageHeader, SearchField, SegmentedControl, Skeleton } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Download, Eye, Maximize2, MailOpen, MoreHorizontal, Pencil, Play, Plus, Printer, Shuffle, Users } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { ActionBar, ActionLabel, actionStyles } from "@/components/action-bar";
import { BackLink } from "@/components/back-link";
import { BrandMark, Leaf, Sheaf, Sprig } from "@/components/betel";
import { Brand } from "@/components/brand";
import { FlowBar, HostShell } from "@/components/host-shell";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { OccasionSwitch } from "@/components/occasion-switch";
import { PeopleGroup } from "@/components/person-avatar";
import { DESK, DESK_CARD, DESK_CARD_WIDTH, DESK_NAV, DESK_SIDE, DESK_TABS, DESK_TOOLS, EDIT_TAB, PREVIEW_TAB, TAB, TABS, TabFace, WorkspacePage } from "@/components/workspace-frame";
import { LAID_OVER } from "@/lib/layout";
import { probablyHost } from "@/lib/visitor";
import { PRESETS } from "@/presets";
import { sampleCard } from "@/presets/sample";
import { fieldFor } from "@/presets/thumbs";
import { orpc } from "@/utils/orpc";

/*
 * Loading states. Each one is built from the classes of the screen it stands for, so nothing moves when the data
 * lands. Words that never change are already there and buttons wait, dimmed; only what has to be fetched is a bar.
 * An invitation still on its way is a blank card, and replies are paper leaves that breathe.
 */

const noop = () => {};
/** The colour the page has until an invitation brings its own. */
const PLAIN = { "--field": "var(--sunken)" } as CSSProperties;
const NO_REPLY = { coming: 0, maybe: 0, declined: 0 };

/** Nothing in it can be reached or read out; a screen reader hears only the label. */
function Busy({ label, children, className, style }: { label: string; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <>
      <span role="status" className="sr-only">
        {label}
      </span>
      <div inert aria-busy="true" className={className} style={style}>
        {children}
      </div>
    </>
  );
}

/** A line of text on its way: exactly as tall as the text around it. Give it the width of the words. */
export function Line({ className }: { className?: string }) {
  return (
    <span className={cn("flex h-[1lh] max-w-full items-center", className)}>
      <Skeleton className="h-[0.7em] w-full rounded-sm" />
    </span>
  );
}

/** An invitation nobody has written on yet. */
export function BlankCard({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <span className={cn("paper @container block aspect-[9/16] overflow-hidden bg-surface text-text", className)} style={style}>
      <span className="absolute inset-0 flex flex-col items-center pt-[34cqw]">
        <Skeleton className="h-[9cqw] w-[58cqw] rounded-[2cqw]" />
        <Skeleton className="mt-[5cqw] h-[9cqw] w-[44cqw] rounded-[2cqw]" />
        <BrandMark className="sheaf-loading mt-[24cqw] w-[24cqw] text-border" />
        <Skeleton className="mb-[14cqw] mt-auto h-[5cqw] w-[36cqw] rounded-[1.5cqw]" />
      </span>
    </span>
  );
}

function Actions({ items }: { items: { icon: typeof Users; label: string; main?: boolean }[] }) {
  return (
    <ActionBar>
      {items.map(({ icon, label, main }) => (
        <span key={label} className={cn(actionStyles(main), "opacity-50")}>
          <ActionLabel icon={icon}>{label}</ActionLabel>
        </span>
      ))}
    </ActionBar>
  );
}

const AddGuests = ({ className, size }: { className?: string; size?: "lg" }) => (
  <Button size={size} disabled className={className} icon={<Plus className="size-5" aria-hidden />}>
    Add guests
  </Button>
);

/* ---------------------------------------------------------------- Home and invitations */

/** The three answers on Home. */
export function ReplyLineSkeleton() {
  return (
    <span className="flex min-h-9 flex-wrap justify-center gap-x-6 gap-y-1 text-lead font-semibold md:justify-start">
      {["w-28", "w-16", "w-20"].map((width) => (
        <span key={width} className="inline-flex items-center gap-2">
          <Leaf state="waiting" className="sheaf-loading h-8 w-6" />
          <Line className={width} />
        </span>
      ))}
    </span>
  );
}

/** Home: the next celebration's card, names and answers, over the whole window. */
export function HomeSkeleton() {
  return (
    <Busy
      label="Loading your next celebration"
      className="flood -mb-16 grid min-h-[calc(100svh-var(--header-h)-0.5rem)] items-center gap-x-16 gap-y-7 pb-10 max-md:-mb-[calc(6rem+env(safe-area-inset-bottom))] max-md:content-center max-md:pb-[calc(7rem+env(safe-area-inset-bottom))] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      style={PLAIN}
    >
      <BlankCard className="w-[min(46vw,11.5rem,23svh)] justify-self-center md:w-[min(100%,22rem,40svh)] md:justify-self-end" />
      <div className="grid min-w-0 justify-items-center gap-6 md:justify-items-start md:gap-8">
        <div className="grid w-full justify-items-center gap-2 md:justify-items-start md:gap-3">
          <Line className="w-20 text-lead" />
          <Line className="w-[min(100%,6.2em)] font-ceremony text-[clamp(2.5rem,6vw,5rem)] leading-[0.98]" />
          <div className="grid justify-items-center text-lead md:justify-items-start">
            <Line className="w-52" />
            <Line className="w-56" />
          </div>
        </div>
        <div className="flex items-end gap-3">
          <Line className="w-[1.2em] font-ceremony text-[4rem] leading-none md:text-[5.5rem]" />
          <Line className="w-24 text-lead" />
        </div>
        <ReplyLineSkeleton />
        <Actions
          items={[
            { icon: Users, label: "Guests", main: true },
            { icon: MailOpen, label: "Overview" },
            { icon: Pencil, label: "Edit card" },
          ]}
        />
      </div>
    </Busy>
  );
}

/** The stage of cards, before it is known how many stand on it: one in front and two behind it. */
function StageSkeleton() {
  return (
    <div className="grid gap-3">
      <div className="relative h-[clamp(19rem,46svh,30rem)]">
        {[2, 1, 0].map((away) => (
          <span key={away} className="absolute inset-0 grid place-items-center">
            <BlankCard className="h-full" style={{ transform: `translate(${(1 - 0.8 ** away) * 390}%, ${away * 14}px) scale(${1 - away * 0.17}) rotate(${away * 3.5}deg)` }} />
          </span>
        ))}
      </div>
      <div className="flex h-8 items-center justify-center gap-3">
        <span className="h-2 w-6 rounded-full bg-current opacity-20" />
        <span className="size-2 rounded-full bg-current opacity-20" />
        <span className="size-2 rounded-full bg-current opacity-20" />
      </div>
    </div>
  );
}

/** Every invitation on its stage, under the title that is already known. */
export function InvitationsSkeleton() {
  return (
    <Busy label="Loading invitations" className="flood grid min-h-[calc(100svh-var(--header-h)-0.5rem)] content-start gap-4 pb-24 max-md:pb-6 md:gap-6 md:pb-10" style={PLAIN}>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="flex items-baseline gap-3 font-ceremony text-display tracking-[-0.015em]">Invitations</h1>
        <Button variant="secondary" disabled icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />}>
          New invitation
        </Button>
      </header>
      <StageSkeleton />
      <div className="grid justify-items-center gap-5">
        <div className="grid w-full justify-items-center gap-1.5">
          <Line className="w-40 text-label" />
          <Line className="w-72 font-ceremony text-display-lg leading-tight" />
          <Line className="w-80" />
        </div>
        <Actions
          items={[
            { icon: MailOpen, label: "Open" },
            { icon: Pencil, label: "Edit card" },
            { icon: Users, label: "Guests", main: true },
            { icon: MoreHorizontal, label: "More" },
          ]}
        />
      </div>
    </Busy>
  );
}

/** Starting an invitation: every design to pick from, or the first question when the design came with the link. */
function NewSkeleton({ picked }: { picked: boolean }) {
  if (picked) {
    return (
      <Busy label="Loading the first question">
        <PageHeader breadcrumbs={<BackLink to="/invitations" label="Invitations" />} title="New invitation" description="Answer a few questions. You can change every word afterwards." />
        <Button variant="ghost" disabled>
          Choose another design
        </Button>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-14">
          <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-6">
            <Line className="w-20 text-label" />
            <Line className="w-96 font-ceremony text-display-lg leading-tight" />
            <div className="grid gap-4">
              <FieldSkeleton />
              <FieldSkeleton />
            </div>
            <div className="flex gap-3">
              <Button size="lg" disabled>
                Next
              </Button>
              <Button size="lg" variant="ghost" disabled>
                Skip
              </Button>
            </div>
          </div>
          <BlankCard className="mx-auto w-[min(100%,20rem,46svh)] md:w-[min(22rem,40svh)]" />
        </div>
      </Busy>
    );
  }
  return (
    <>
      <Busy label="Loading designs">
        <PageHeader breadcrumbs={<BackLink to="/invitations" label="Invitations" />} title="New invitation" description="Pick a design. You can change every word on it afterwards." />
        <div className="grid gap-6">
          <OccasionSwitch value="wedding" onChange={noop} />
          <SearchField label="Find a design" value="" onValueChange={noop} placeholder="Try a colour, like ivory or teal" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="grid content-start gap-3">
                <BlankCard className="mx-auto w-full max-w-[min(100%,calc((100dvh-16rem)*0.5625))]" />
                <div className="grid gap-1">
                  <Line className="w-3/5 font-ceremony text-title" />
                  <Line className="w-11/12 text-label" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Busy>
      <FlowBar>
        <Button size="lg" disabled>
          Use this design
        </Button>
      </FlowBar>
    </>
  );
}

function FieldSkeleton() {
  return (
    <div className="grid gap-1.5">
      <Line className="w-24 text-label" />
      <Skeleton className="h-12 rounded-md" />
    </div>
  );
}

/* ---------------------------------------------------------------- one invitation's desk */

/** On a phone the tabs scroll sideways, so the open one is brought to the middle, as the desk does. */
function centre(tab: HTMLLIElement | null) {
  const list = tab?.parentElement;
  if (list) list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
}

/** The desk before its card is known. When the list was open before, the card is, and the desk already has its colour. */
function WorkspaceSkeleton({ id, path, children }: { id: string; path: string; children: ReactNode }) {
  const card = useQueryClient().getQueryData(orpc.invitations.get.queryKey({ input: { id } }))?.card;
  return (
    <div className={DESK} style={card ? ({ "--field": fieldFor(card.preset, card.look) } as CSSProperties) : PLAIN}>
      <aside inert className={DESK_SIDE}>
        <div className={DESK_CARD}>
          <span className={cn("block", DESK_CARD_WIDTH)}>{card ? <InvitationThumb card={card} size="sm" className="w-full" /> : <BlankCard className="paper-sm w-full" />}</span>
          <WorkspaceNames title={card ? invitationTitle(card) : null} date={card ? invitationDate(card) : null} />
        </div>
        <div className={DESK_NAV}>
          <ul className={DESK_TABS}>
            {TABS.map(({ to, label, icon }) => {
              const here = path === to.replace("$id", id);
              return (
                <li key={to} ref={here ? centre : undefined} className="shrink-0">
                  <span className={cn(TAB, here ? "bg-young text-[#12392a]" : "text-text-muted")}>
                    <TabFace icon={icon} label={label} />
                  </span>
                </li>
              );
            })}
            {[EDIT_TAB, PREVIEW_TAB].map((tab, i) => (
              <li key={tab.label} className={i === 0 ? DESK_TOOLS : "shrink-0"}>
                <span className={cn(TAB, "text-text-muted")}>
                  <TabFace {...tab} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="min-w-0 pt-5 lg:pt-3">{children}</div>
    </div>
  );
}

/** Whose invitation it is and when, under its card on the desk. */
export function WorkspaceNames({ title, date }: { title: string | null; date: string | null }) {
  return (
    <div className="min-w-0 flex-1 lg:w-full">
      <p className="text-balance break-words font-ceremony text-title leading-tight">{title ?? <Line className="w-40 lg:mx-auto" />}</p>
      <p className="mt-0.5 text-label opacity-85">{date ?? <Line className="w-32 lg:mx-auto" />}</p>
    </div>
  );
}

/** Stands in for the guests: the four answers, the search and the families. */
export function GuestRowsSkeleton() {
  return (
    <Busy label="Loading guests" className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-surface p-1.5 shadow-rest md:grid-cols-4">
        {(["Coming", "No reply", "Maybe", "Can't come"] as const).map((label) => (
          <span key={label} className="flex min-h-18 items-center gap-3 px-3 md:px-4">
            <Leaf state="waiting" className="sheaf-loading h-12 w-9 shrink-0" />
            <span className="grid">
              <Line className="w-9 font-ceremony text-display leading-none" />
              <span className="text-label font-semibold">{label}</span>
            </span>
          </span>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
        <SearchField hideLabel label="Find a guest" value="" onValueChange={noop} placeholder="Find a name or table" />
        <Button variant="secondary" className="h-12" disabled icon={<Download className="size-5" strokeWidth={1.75} aria-hidden />}>
          Excel
        </Button>
      </div>
      <ul className="grid grid-cols-[minmax(0,1fr)] divide-y divide-border overflow-hidden rounded-xl bg-surface shadow-rest">
        {[2, 1, 4, 2, 3, 1, 2].map((seats, i) => (
          <li key={i} className="flex items-center gap-1 py-1.5 pr-2 md:gap-2 md:pr-4">
            <span className="grid min-w-0 flex-1 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-2 py-2 pl-2 md:grid-cols-[6rem_minmax(0,1fr)_minmax(0,14rem)] md:gap-x-4 md:pl-3">
              <Sprig counts={{ ...NO_REPLY, waiting: seats }} className="sheaf-loading w-full" />
              <span className="grid min-w-0">
                <Line className={cn("text-body leading-snug", i % 2 ? "w-36" : "w-28")} />
                <Line className="w-24 text-label" />
                <Line className="w-40 text-label" />
              </span>
              <Line className="w-32 text-label max-md:hidden" />
            </span>
            <span className="grid size-11 place-items-center text-text-muted opacity-50">
              <MoreHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
            </span>
          </li>
        ))}
      </ul>
    </Busy>
  );
}

/** Stands in for `ReplyBoard`: the sheaf over its count, then the families. */
export function RepliesSkeleton() {
  return (
    <Busy label="Loading replies" className="grid gap-x-12 gap-y-8 rounded-xl bg-surface px-5 py-7 shadow-rest md:px-10 md:py-10 xl:grid-cols-[5fr_6fr]">
      <div className="self-center">
        <ReplyCountSkeleton />
      </div>
      <div className="grid min-w-0 content-start gap-2">
        <div className="flex min-h-11 items-center">
          <Line className="w-44 font-ceremony text-title" />
        </div>
        <div className="grid">
          {["w-36", "w-28", "w-32", "w-24", "w-36"].map((width, i) => (
            <div key={i} className="flex min-h-16 items-center gap-3">
              <Leaf state="waiting" className="sheaf-loading h-11 w-8 shrink-0" />
              <span className="grid min-w-0 flex-1">
                <Line className={cn("leading-snug", width)} />
                <Line className="w-28 text-label" />
              </span>
              <Skeleton className="size-11 rounded-md" />
            </div>
          ))}
        </div>
        <div className="mt-3 border-t border-border pt-5">
          <AddGuests className="w-full" />
        </div>
      </div>
    </Busy>
  );
}

/** Stands in for `ReplyCount` with its sheaf on top. */
export function ReplyCountSkeleton() {
  return (
    <div className="grid items-center gap-6">
      <Sheaf counts={{ ...NO_REPLY, waiting: 28 }} label="" className="sheaf-loading mx-auto max-h-72 max-w-[27rem] md:max-h-96" />
      <div className="grid content-start justify-items-start gap-4">
        <div className="flex items-end gap-2.5">
          <Line className="w-16 font-ceremony text-[3.5rem] leading-none" />
          <Line className="w-36 text-lead" />
        </div>
        <div className="flex h-6 items-center gap-5 text-label">
          <Line className="w-20" />
          <Line className="w-20" />
        </div>
      </div>
    </div>
  );
}

/** Stands in for `TogetherPanel`. */
export function TogetherSkeleton() {
  return (
    <Busy label="Loading who looks after it" className="grid content-between gap-6 rounded-xl bg-young p-6 text-[#12392a] md:p-8">
      <div>
        <h2 className="font-ceremony text-heading leading-tight">Who looks after it</h2>
        <p className="mt-1 text-label">Press a place to invite someone. They can add guests and see every reply.</p>
      </div>
      <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className="grid justify-items-center gap-1.5 text-label">
            <Skeleton className="size-14 rounded-full" />
            <Line className="w-12" />
          </span>
        ))}
      </div>
    </Busy>
  );
}

/** Stands in for `TagEntry`. */
export function TagEntrySkeleton() {
  return (
    <Busy label="Loading the family tag" className="grid content-between gap-6 rounded-xl bg-betel p-6 md:p-8">
      <div>
        <Line className="w-72 font-ceremony text-heading leading-tight" />
        <Line className="mt-1 w-52 text-label" />
      </div>
      <div className="grid gap-3">
        <div className="flex h-14 items-end justify-between">
          <Skeleton className="size-14 rounded-full" />
          <Skeleton className="size-14 rounded-lg" />
        </div>
        <Skeleton className="h-2.5 rounded-full" />
        <div className="flex justify-between text-label">
          <Line className="w-16" />
          <Line className="w-16" />
        </div>
      </div>
    </Busy>
  );
}

/** The order the seating is made in. */
export const ARRANGEMENT_STEPS = [
  { value: "map", label: "1. Hall" },
  { value: "tables", label: "2. Tables" },
  { value: "guests", label: "3. Guests" },
];

/** Stands in for the seating: how far it has come, then every family with its table, or the hall. */
export function ArrangementsSkeleton({ view }: { view: string }) {
  return (
    <Busy label="Loading the hall" className="grid grid-cols-[minmax(0,1fr)] gap-4 print:hidden">
      <SegmentedControl aria-label="Step" value={view} onValueChange={noop} options={ARRANGEMENT_STEPS} className="max-w-md" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 rounded-xl bg-surface px-4 py-5 shadow-rest sm:p-6">
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="mr-auto">
              <Line className="w-48 font-ceremony text-heading leading-tight" />
              <Line className="w-40" />
            </div>
            {view === "map" ? null : <Skeleton className="h-12 w-full rounded-md md:w-72" />}
          </div>
          <Skeleton className="h-2 rounded-full" />
        </div>
        {view === "map" ? (
          <Skeleton className="aspect-[4/3] w-full rounded-lg" />
        ) : (
          <div>
            <div className="flex items-baseline justify-between border-b border-border-strong pb-2">
              <Line className="w-32 font-ceremony text-title" />
              <Line className="w-16 text-label" />
            </div>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-8 xl:grid-cols-2 [&>li]:border-b [&>li]:border-border">
              {["w-36", "w-28", "w-32", "w-24", "w-40", "w-28", "w-32", "w-36"].map((width, i) => (
                <li key={i} className="flex min-h-18 items-center gap-4 py-3 sm:px-3">
                  <Skeleton className="m-1 size-14 shrink-0 rounded-full" />
                  <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)]">
                    <Line className={cn("leading-snug", width)} />
                    <Line className="w-44 text-label" />
                  </span>
                  <Skeleton className="h-9 w-28 shrink-0 rounded-full" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Busy>
  );
}

/** The print workspace: the paper, then its choices beside it (under it on a phone). */
export function PrintSkeleton({ inDialog = false }: { inDialog?: boolean }) {
  const heading = "font-ceremony text-title leading-tight";
  return (
    <div className="@container">
      <Busy label="Loading the print preview" className="flex flex-col gap-6 @xl:grid @xl:grid-cols-[minmax(0,1fr)_17rem] @xl:items-start @xl:gap-8 @3xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="grid min-w-0 gap-2 rounded-lg bg-sunken p-3 @xl:p-5">
          <div className={cn("grid h-[30svh] min-h-44 place-items-center", inDialog ? "@xl:h-[min(50svh,28rem)]" : "@xl:h-[calc(100svh-25rem)] @xl:min-h-80")}>
            <BlankCard className="aspect-[148/210] h-full" />
          </div>
          <div className="flex min-h-11 items-center justify-center text-label">
            <Line className="w-40" />
          </div>
        </div>
        <div className="grid min-w-0 gap-6 [&>section+section]:border-t [&>section+section]:border-border [&>section+section]:pt-6">
          <section className="grid gap-3">
            <h2 className={heading}>What to print</h2>
            <Skeleton className="h-13 rounded-md" />
          </section>
          <section className="grid gap-3">
            <h2 className={heading}>Who gets one</h2>
            <div className="flex flex-wrap gap-2">
              {["w-20", "w-28", "w-28", "w-24"].map((width, i) => (
                <Skeleton key={i} className={cn("h-11 rounded-full", width)} />
              ))}
            </div>
            <Line className="w-40 text-label" />
            <div className="flex min-h-11 items-center">
              <Line className="w-32" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span>
                <span className="block font-semibold">Blank cards</span>
                <span className="block text-label text-text-muted">To fill in by hand.</span>
              </span>
              <Skeleton className="h-12 w-36 rounded-full" />
            </div>
          </section>
          <section className="grid gap-4">
            <h2 className={heading}>Paper</h2>
            <Skeleton className="h-32 rounded-md" />
            <FieldSkeleton />
          </section>
        </div>
      </Busy>
      {inDialog ? null : (
        <FlowBar>
          <div className="grid text-label">
            <Line className="w-16" />
            <Line className="w-24" />
          </div>
          <div className="flex shrink-0 gap-2 sm:gap-3">
            <Button variant="secondary" disabled icon={<Printer className="size-5" aria-hidden />} className="max-sm:px-3">
              <span className="max-sm:sr-only">Print</span>
            </Button>
            <Button disabled icon={<Download className="size-5" aria-hidden />}>
              <span>
                Download<span className="max-sm:sr-only"> PDF</span>
              </span>
            </Button>
          </div>
        </FlowBar>
      )}
    </div>
  );
}

/** The game's dark table: the leaf they run on, and the two sides. */
export function TagGameSkeleton() {
  return (
    <Busy label="Loading the game" className="dark relative grid justify-items-center gap-x-8 gap-y-6 overflow-hidden rounded-xl bg-[#0e2c20] px-4 pb-8 pt-7 text-text shadow-raised sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:pt-8">
      <div className="grid w-full content-center justify-items-center gap-7 lg:order-last">
        <div className="grid w-full justify-items-center gap-2 pt-4">
          <Line className="w-64 font-ceremony text-[clamp(2rem,6vw,2.75rem)] leading-[0.98]" />
          <Line className="w-80" />
        </div>
        <div className="grid w-full max-w-2xl gap-4">
          <div className="flex justify-between">
            {[0, 1].map((side) => (
              <div key={side} className={cn("flex items-center gap-3 sm:gap-4", side === 1 && "flex-row-reverse")}>
                <Skeleton className={cn("size-14 sm:size-18", side === 0 ? "rounded-full" : "rounded-lg")} />
                <div className={cn("grid", side === 1 && "justify-items-end")}>
                  <Line className="w-20" />
                  <Line className="w-12 font-ceremony text-[clamp(2.5rem,9vw,4rem)] leading-[0.9]" />
                  <Line className="w-14 text-label" />
                </div>
              </div>
            ))}
          </div>
          <Skeleton className="h-4 rounded-full" />
        </div>
      </div>
      <div className="grid aspect-[0.907] w-full max-w-[min(34rem,calc((100dvh-17rem)*0.907))] place-items-center">
        <Leaf state="waiting" className="sheaf-loading h-full max-w-full rotate-180 scale-x-[1.3]" />
      </div>
      <div className="order-last flex w-full items-center justify-between gap-4 border-t border-border pt-3 lg:col-span-2">
        <span className="grid min-h-12 flex-1 grid-cols-[minmax(0,1fr)] content-center">
          <Line className="w-96" />
          <Line className="w-40" />
        </span>
        <Skeleton className="h-11 w-36 rounded-md" />
      </div>
    </Busy>
  );
}

/** The card editor: its bar, the card and the options. It covers the app's own bars, as the editor does. */
export function EditorSkeleton() {
  return (
    <Busy label="Loading card" className="fixed inset-0 z-(--z-overlay) flex flex-col bg-background">
      <div className="flex shrink-0 items-center gap-1 px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:gap-2 md:px-4">
        <span className="grid size-11 place-items-center">
          <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="grid min-w-0 flex-1">
          <Line className="w-32 text-body leading-tight max-sm:hidden" />
          <Line className="w-16 text-label" />
        </div>
        <Button variant="secondary" disabled className="max-md:size-11 max-md:p-0" icon={<Eye className="size-5" strokeWidth={1.75} aria-hidden />}>
          <span className="max-md:hidden">Preview as guest</span>
        </Button>
        <Button className="ml-1" disabled>
          Done
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 max-md:flex-col">
        <div className="grid min-h-0 min-w-0 flex-1 place-items-center p-4 [container-type:size] md:p-8">
          <BlankCard className="w-[min(100cqw,56.25cqh)]" />
        </div>
        <div className="mb-4 mr-4 w-[25rem] shrink-0 overflow-hidden rounded-xl bg-surface p-3 shadow-rest max-md:hidden">
          {["w-20", "w-24", "w-20", "w-16", "w-20", "w-16", "w-24", "w-20", "w-24", "w-16"].map((width, i) => (
            <div key={i} className="flex min-h-16 items-center gap-4 px-3">
              <Skeleton className="size-5 shrink-0" />
              <span className="grid flex-1">
                <Line className={width} />
                <Line className="w-44 text-label" />
              </span>
            </div>
          ))}
        </div>
        <div className="flex shrink-0 gap-1 overflow-hidden bg-surface px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-sheet md:hidden">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="grid min-h-14 min-w-[4.6rem] content-center justify-items-center gap-1 text-label">
              <Skeleton className="size-5" />
              <Line className="w-11" />
            </span>
          ))}
        </div>
      </div>
    </Busy>
  );
}

/** The hall editor: a room on graph paper, what can be added on the left and the floor on the right. */
export function HallEditorSkeleton() {
  return (
    <Busy label="Loading the hall" className="graph-paper fixed inset-0 z-(--z-overlay) flex flex-col text-text [--k:2rem] [--x:0px] [--y:0px]">
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-surface px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:px-4">
        <span className="grid size-11 place-items-center">
          <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <h1 className="font-ceremony text-title">Hall map</h1>
        <div className="flex h-[3.375rem] items-center gap-1 max-md:order-last max-md:w-full md:ml-3">
          <Skeleton className="h-11 w-24 rounded-full" />
        </div>
        <Button className="ml-auto" disabled>
          Done
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 max-md:flex-col md:gap-3 md:p-4">
        <div className="grid max-h-full w-72 shrink-0 gap-4 self-start overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-rest max-md:hidden">
          {[
            { title: "w-24", things: 3 },
            { title: "w-28", things: 9 },
            { title: "w-24", things: 6 },
          ].map(({ title, things }, i) => (
            <div key={i} className="grid gap-1">
              <Line className={cn("text-lead", title)} />
              <div className="grid grid-cols-3 gap-1">
                {Array.from({ length: things }, (_, thing) => (
                  <span key={thing} className="grid justify-items-center gap-1 py-1.5 text-label">
                    <Skeleton className="h-11 w-14" />
                    <Line className="w-12" />
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="grid min-h-0 min-w-0 flex-1 place-items-center p-8 [container-type:size]">
          <div className="aspect-square w-[min(88cqw,88cqh)] border-8 border-border bg-surface p-[8%]">
            <div className="grid h-full grid-cols-3 content-around justify-items-center">
              <Skeleton className="col-span-3 h-12 w-3/5 rounded-sm" />
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="aspect-square w-1/2 max-w-20 rounded-full" />
              ))}
            </div>
          </div>
        </div>
        <div className="grid w-80 shrink-0 gap-5 self-start rounded-xl border border-border bg-surface p-4 shadow-rest max-lg:hidden">
          <FieldSkeleton />
          <div className="grid gap-3">
            <Skeleton className="h-11 rounded-full" />
            <Skeleton className="h-11 rounded-full" />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-18" />
            ))}
          </div>
          <Skeleton className="h-11 rounded-md" />
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          <Skeleton className="h-13 rounded-md" />
          <Skeleton className="h-13 rounded-md" />
        </div>
      </div>
    </Busy>
  );
}

/** A page of the desk while its code loads. The desk around it stays. */
function DeskPage({ path }: { path: string }) {
  const view = useRouterState({ select: (s) => (s.location.search as { view?: string }).view ?? "guests" });
  if (path.endsWith("/overview")) {
    return (
      <WorkspacePage sheet={false} title={<Line className="w-56" />} line={<Line className="w-72" />}>
        <div className="grid gap-4">
          <RepliesSkeleton />
          <div className="grid gap-4 xl:grid-cols-2">
            <TogetherSkeleton />
            <TagEntrySkeleton />
          </div>
        </div>
      </WorkspacePage>
    );
  }
  if (path.endsWith("/arrangements")) {
    return (
      <WorkspacePage
        sheet={false}
        title="Arrangements"
        line="Give every family a table."
        action={
          <div className="flex gap-2 text-text">
            <Button variant="secondary" disabled className="max-sm:w-11 max-sm:px-0" icon={<Printer className="size-5" strokeWidth={1.75} aria-hidden />}>
              <span className="max-sm:sr-only">Print</span>
            </Button>
            <Button variant="secondary" disabled className="max-sm:w-11 max-sm:px-0" icon={<Download className="size-5" strokeWidth={1.75} aria-hidden />}>
              <span className="max-sm:sr-only">Excel</span>
            </Button>
          </div>
        }
      >
        <ArrangementsSkeleton view={view} />
      </WorkspacePage>
    );
  }
  if (path.endsWith("/print")) {
    return (
      <WorkspacePage title="Print or save as PDF">
        <PrintSkeleton />
      </WorkspacePage>
    );
  }
  if (path.endsWith("/tag")) {
    return (
      <WorkspacePage sheet={false} title="Family tag">
        <TagGameSkeleton />
      </WorkspacePage>
    );
  }
  // An invitation opens on its guests.
  return (
    <WorkspacePage sheet={false} title="Guests" line={<Line className="w-40" />} action={<AddGuests size="lg" />}>
      <GuestRowsSkeleton />
    </WorkspacePage>
  );
}

const usePath = () => useRouterState({ select: (s) => s.location.pathname.replace(/(.)\/$/, "$1") });

/** For the pages inside an invitation: the router shows it where the page goes, with the desk already around it. */
export function DeskPageSkeleton() {
  const path = usePath();
  if (path.endsWith("/edit")) return <EditorSkeleton />;
  if (path.endsWith("/hall")) return <HallEditorSkeleton />;
  return <DeskPage path={path} />;
}

/* ---------------------------------------------------------------- designs */

/** The gallery: a stage of designs, then every design as a block. */
function DesignsSkeleton({ occasion }: { occasion: "wedding" | "birthday" }) {
  return (
    <Busy label="Loading designs">
      <div className="relative">
        <div className="absolute inset-x-0 top-2 z-30 flex justify-center">
          <OccasionSwitch value={occasion} onChange={noop} />
        </div>
        <div className="flood grid grid-cols-[minmax(0,1fr)] gap-6 pb-28 pt-[4.5rem] md:pb-32 md:pt-20" style={PLAIN}>
          <h1 className="text-balance text-center font-ceremony text-display leading-tight">{occasion === "birthday" ? "Birthday designs" : "Wedding designs"}</h1>
          <StageSkeleton />
          <div className="grid justify-items-center gap-4">
            <div className="grid w-full justify-items-center gap-1">
              <p className="min-h-5" />
              <Line className="w-80 font-ceremony text-display-lg leading-tight md:text-[3.5rem] md:leading-none" />
              <div className="mt-1 grid min-h-[3lh] w-full content-start justify-items-center sm:min-h-[2lh]">
                <Line className="w-96" />
                <Line className="w-52" />
              </div>
              <Line className="w-32 text-label" />
            </div>
            <div className="flex min-h-11 items-center gap-5">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="size-6 rounded-full" />
              ))}
            </div>
            <Actions
              items={[
                { icon: Shuffle, label: "Surprise me" },
                { icon: Play, label: "Try it", main: true },
                { icon: Maximize2, label: "Full screen" },
              ]}
            />
          </div>
        </div>
        <ul className={cn(LAID_OVER, "grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4")}>
          {[true, false, false, false, false, true].map((wide, i) => (
            <li key={i} className={cn("relative h-64 overflow-hidden rounded-xl bg-surface p-4 shadow-rest md:h-96 md:p-6", wide && "col-span-2")}>
              <Line className={cn("font-ceremony text-title", wide ? "w-2/5" : "w-3/4")} />
              <BlankCard className={cn("!absolute", wide ? "right-[12%] top-8 w-[34%] md:right-[13%] md:top-12 md:w-[36%]" : "-right-3 top-24 w-[66%] rotate-6 md:-right-4 md:top-40 md:w-[62%]")} />
            </li>
          ))}
        </ul>
      </div>
    </Busy>
  );
}

/** One design. Its colour, poster and words come with the app, so only the working page is still to come. */
function DesignSkeleton({ id }: { id: PresetId }) {
  const { name, blurb } = PRESETS[id];
  return (
    <Busy label={`Loading ${name}`}>
      <div
        className="flood grid justify-items-center gap-5 pb-32 pt-3 md:pb-36 [--gap:clamp(1.5rem,3.5vw,4rem)] [--side:min(17vw,13.5rem)] [--tall:clamp(26rem,calc(100svh-21rem),46rem)] max-lg:[--tall:clamp(26rem,calc(100svh-14rem),46rem)]"
        style={{ "--field": fieldFor(id) } as CSSProperties}
      >
        <div className="justify-self-start">
          <BackLink to="/designs" label="All designs" />
        </div>
        <div className="relative" style={{ width: "calc(var(--tall) / 2)" }}>
          <div className="grid aspect-[390/780] place-items-center overflow-hidden shadow-overlay" style={{ backgroundColor: "color-mix(in oklab, var(--field) 80%, black)" }}>
            <InvitationThumb card={sampleCard(id)} size="lg" className="h-full w-auto max-w-none" />
          </div>
          {["right-full mr-(--gap)", "left-full ml-(--gap)", "right-full mr-[calc(var(--gap)*2+var(--side))] max-xl:hidden", "left-full ml-[calc(var(--gap)*2+var(--side))] max-xl:hidden"].slice(0, occasionOf({ preset: id }) === "birthday" ? 2 : 4).map((place) => (
            <span key={place} className={cn("absolute top-1/2 w-(--side) -translate-y-1/2 max-md:hidden", place)}>
              <BlankCard className="w-full" />
            </span>
          ))}
        </div>
      </div>
      <div className={cn(LAID_OVER, "grid gap-x-12 gap-y-8 rounded-xl bg-surface px-5 py-7 shadow-rest md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start")}>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <h1 className="text-balance font-ceremony text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] tracking-[-0.015em]">{name}</h1>
            <p className="max-w-[46ch] text-pretty text-lead text-text-muted">{blurb}</p>
            <Line className="w-52" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" disabled>
              Use this design
            </Button>
            <Button size="lg" variant="secondary" disabled icon={<Maximize2 className="size-5" strokeWidth={1.75} aria-hidden />}>
              Full screen
            </Button>
          </div>
        </div>
        <Skeleton className="h-13 rounded-md" />
      </div>
    </Busy>
  );
}

/* ---------------------------------------------------------------- profile and admin */

function ProfileSkeleton() {
  return (
    <Busy label="Loading your profile" className="grid grid-cols-[minmax(0,1fr)]">
      <div className="flood pb-28 pt-4 md:pb-36 md:pt-8" style={PLAIN}>
        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12">
          <div className="grid min-w-0 justify-items-center gap-5 md:justify-items-start">
            <Skeleton className="size-28 rounded-full" />
            <div className="grid w-full min-w-0 justify-items-center gap-1 md:justify-items-start">
              <Line className="w-56 font-ceremony text-display-lg leading-tight md:text-[3.5rem] md:leading-none" />
              <Line className="w-48" />
              <Line className="mt-2 w-44 text-label" />
            </div>
          </div>
          <div className="flex justify-center md:pr-6">
            {[-1, 0, 1].map((i) => (
              <span key={i} className={cn("w-24 md:w-36", i > -1 && "-ml-10 md:-ml-16")} style={{ rotate: `${i * 6}deg`, translate: `0 ${Math.abs(i) * 9}px` }}>
                <BlankCard className="paper-sm w-full" />
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className={cn(LAID_OVER, "grid gap-x-14 gap-y-10 rounded-xl bg-surface px-5 py-8 shadow-rest md:px-10 md:py-10 lg:grid-cols-2")}>
        <div className="grid content-start gap-4">
          <div>
            <h2 className="font-ceremony text-title leading-tight">How the app looks</h2>
            <p className="mt-0.5 text-label text-text-muted">On this device. Invitations keep their own look.</p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center text-label font-semibold">
            {["Light", "Dark", "Match device"].map((look) => (
              <span key={look} className="grid gap-2">
                <Skeleton className="aspect-[10/7] rounded-lg" />
                {look}
              </span>
            ))}
          </div>
        </div>
        <div className="grid content-start gap-4">
          <h2 className="font-ceremony text-title leading-tight">How you use it</h2>
          <div className="grid gap-3">
            <Skeleton className="h-13 rounded-md" />
            <Line className="w-80 text-label" />
          </div>
        </div>
        <div className="grid gap-4 lg:col-span-2">
          <div>
            <h2 className="font-ceremony text-title leading-tight">How you sign in</h2>
            <p className="mt-0.5 text-label text-text-muted">Connect both, and either one opens this account.</p>
          </div>
          <div className="grid gap-x-10 lg:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="flex min-h-16 items-center gap-4 py-2">
                <Skeleton className="size-6 rounded-full" />
                <span className="grid flex-1">
                  <Line className="w-20" />
                  <Line className="w-28 text-label" />
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-4 lg:col-span-2">
          <h2 className="font-ceremony text-title leading-tight">Where you're signed in</h2>
          <div className="grid gap-x-10 lg:grid-cols-2">
            <div className="flex min-h-16 items-center gap-4 py-2">
              <Skeleton className="size-6" />
              <span className="grid flex-1">
                <Line className="w-40" />
                <Line className="w-20 text-label" />
              </span>
              <Button variant="secondary" disabled>
                Sign out
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Busy>
  );
}

/** The admin page: how it grows, what is chosen, then everyone. */
export function AdminSkeleton() {
  return (
    <Busy label="Loading admin" className="grid grid-cols-[minmax(0,1fr)] gap-6 md:gap-8">
      <PageHeader title="Admin" description="Everyone using Invite Me and every invitation on it. Guests' names and links are never shown here." className="mb-0" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="grid content-between gap-6 rounded-xl bg-betel p-5 shadow-rest md:p-7">
          <div>
            <Line className="w-20 font-ceremony text-[3.25rem] leading-none" />
            <Line className="mt-1 w-48 text-label" />
          </div>
          <div className="flex h-36 items-end gap-1.5 md:gap-2">
            {[20, 34, 26, 48, 40, 58, 44, 66, 52, 78, 64, 90].map((height, i) => (
              <span key={i} className="flex-1" style={{ height: `${height}%` }}>
                <Skeleton className="size-full rounded-sm" />
              </span>
            ))}
          </div>
        </div>
        <div className="grid content-between gap-5 rounded-xl bg-young p-5 text-[#12392a] shadow-rest md:p-7">
          <div>
            <h2 className="font-ceremony text-heading leading-tight">Most chosen designs</h2>
            <Line className="mt-1 w-44 text-label" />
          </div>
          <div className="flex items-end gap-3 text-label">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="min-w-0 flex-1" style={{ maxWidth: `${8 - i * 0.9}rem` }}>
                <BlankCard className="paper-sm w-full" />
                <Line className="mt-2 w-3/4" />
                <Line className="w-2/3" />
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-xl bg-surface p-4 shadow-rest md:p-6">
        <Skeleton className="h-13 rounded-md sm:max-w-sm" />
        <SearchField hideLabel label="Search" value="" onValueChange={noop} placeholder="Name or email" />
        <div className="flex gap-2">
          <Skeleton className="h-11 w-20 rounded-full" />
          <Skeleton className="h-11 w-28 rounded-full" />
        </div>
        <div className="grid">
          {["w-36", "w-28", "w-40", "w-32", "w-28"].map((width, i) => (
            <div key={i} className="flex min-h-16 items-center gap-4 py-2">
              <Skeleton className="size-11 rounded-full" />
              <span className="grid min-w-0 flex-1">
                <Line className={width} />
                <Line className="w-48 text-label" />
              </span>
              <span className="grid justify-items-end text-label">
                <Line className="w-16" />
                <Line className="w-20" />
              </span>
            </div>
          ))}
        </div>
      </div>
    </Busy>
  );
}

/* ---------------------------------------------------------------- picking one */

/** Picks the loading state that matches the page being opened. The router shows it while a route loads. */
export function PageSkeleton() {
  const path = usePath();
  const search = useRouterState({ select: (s) => s.location.search as { occasion?: string; preset?: string } });
  if (path === "/") return <HomeSkeleton />;
  if (path === "/invitations") return <InvitationsSkeleton />;
  if (path === "/invitations/new") return <NewSkeleton picked={Boolean(search.preset)} />;
  if (path === "/designs") return <DesignsSkeleton occasion={search.occasion === "birthday" ? "birthday" : "wedding"} />;
  if (path === "/profile") return <ProfileSkeleton />;
  if (path === "/admin") return <AdminSkeleton />;
  const design = path.startsWith("/designs/") ? PRESET_IDS.find((id) => path === `/designs/${id}`) : undefined;
  if (design) return <DesignSkeleton id={design} />;
  const invitation = /^\/invitations\/([^/]+)/.exec(path)?.[1];
  // Pages of plain words arrive with their words.
  if (!invitation) return null;
  if (/\/(edit|hall)$/.test(path)) return <DeskPageSkeleton />;
  return (
    <WorkspaceSkeleton id={invitation} path={path === `/invitations/${invitation}` ? `${path}/guests` : path}>
      <DeskPage path={path} />
    </WorkspaceSkeleton>
  );
}

/** `PageSkeleton` for pages that bring their own shell. */
export function PublicPageSkeleton() {
  return (
    <HostShell signedIn={probablyHost()}>
      <PageSkeleton />
    </HostShell>
  );
}

/* ---------------------------------------------------------------- outside the app's shell */

/** Stands in for a guest's invitation while it loads. */
export function GuestSkeleton() {
  return (
    <Busy label="Loading your invitation" className="grid h-svh place-items-center overflow-hidden bg-background">
      <BlankCard className="w-[min(62vw,18rem,34svh)]" />
    </Busy>
  );
}

/** The ways to sign in, before it is known which are on. */
export function SignInSkeleton() {
  return (
    <Busy label="Checking sign-in options" className="grid gap-3">
      <Skeleton className="h-13 rounded-md" />
      <Skeleton className="h-13 rounded-md" />
      <div className="border-t border-border pt-4 text-label">
        <Line className="w-44" />
      </div>
      <FieldSkeleton />
      <Skeleton className="h-13 rounded-md" />
    </Busy>
  );
}

/** What sign-in shows beside the form: the sheaf, and some of the people you might ask. Decorative. */
export function SignInArt() {
  return (
    <div aria-hidden className="relative hidden overflow-hidden bg-young md:block">
      <div className="absolute left-[8%] top-[10%]">
        <PeopleGroup names={["Silva family", "Aunty Nirmala", "Uncle Ranjith", "Kasun & Dilini", "Perera family"]} size={84} max={5} />
      </div>
      <Sheaf counts={{ ...NO_REPLY, waiting: 0, coming: 44 }} label="" className="absolute bottom-[7%] left-[8%] max-h-[66%] w-[84%]" />
    </div>
  );
}

/** Sign-in while its page loads: the same two halves. */
export function LoginSkeleton() {
  return (
    <main className="grid min-h-svh md:grid-cols-2">
      <div className="mx-auto grid w-full max-w-lg content-center justify-items-start gap-8 px-6 py-12 lg:max-w-xl">
        <Brand withName />
        <div className="grid max-w-md gap-4">
          <h1 className="text-balance font-ceremony text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] tracking-[-0.015em]">Sign in to send your invitations.</h1>
          <p className="text-pretty text-lead text-text-muted">No password to remember.</p>
        </div>
        <div className="w-full max-w-md">
          <SignInSkeleton />
        </div>
      </div>
      <SignInArt />
    </main>
  );
}

/** Stands in for an offer to help with an invitation: its card on one side, the question on the other. */
export function JoinSkeleton() {
  return (
    <Busy label="Opening the link" className="grid min-h-svh lg:grid-cols-2">
      <div className="grid place-items-center bg-sunken px-6 pb-10 pt-[calc(var(--header-h)+2rem)] lg:pb-16">
        <BlankCard className="w-52 -rotate-2 sm:w-64 lg:w-[min(27rem,calc((100svh-12rem)*9/16))]" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] content-center justify-items-start gap-6 px-6 py-10 md:px-12 lg:px-16 lg:pt-[calc(var(--header-h)+2rem)]">
        <Line className="w-44 text-lead" />
        <Line className="w-96 text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08]" />
        <div className="grid text-body">
          <Line className="w-48" />
          <Line className="w-40" />
        </div>
        <ul className="w-full max-w-xl divide-y divide-border border-y border-border text-body font-semibold">
          {["w-72", "w-64", "w-60"].map((width) => (
            <li key={width} className="flex items-center gap-3 py-3">
              <Leaf state="waiting" className="sheaf-loading h-8 w-7 shrink-0" />
              <Line className={width} />
            </li>
          ))}
        </ul>
        <div className="grid w-full max-w-xl gap-2 sm:grid-cols-[2fr_1fr]">
          <Skeleton className="h-13 rounded-md" />
          <Skeleton className="h-13 rounded-md" />
        </div>
      </div>
    </Busy>
  );
}
