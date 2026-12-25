import { Skeleton } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ArrangementsSkeleton } from "@/components/arrangements";
import { HeroSheaf, Sheaf } from "@/components/betel";
import { LAID_OVER } from "@/lib/layout";

/*
 * Loading states. Each one holds the layout of the screen it stands for (same columns, rules and poster
 * sizes), so nothing jumps when the data lands. Replies load as a hand of paper leaves that breathes: the same
 * leaves that turn green a moment later.
 */

function Busy({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      {children}
    </div>
  );
}

const TITLE = "h-[clamp(2.25rem,5vw,3.5rem)] max-w-full";

/** Stands in for `ReplyCount`: the big number, the key and the sheaf. */
export function ReplyCountSkeleton() {
  return (
    <Busy label="Loading replies" className="grid grid-cols-[minmax(0,1fr)_minmax(0,10rem)] items-center gap-x-4 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] md:gap-10">
      <div className="grid content-start gap-4 ">
        <Skeleton className="h-14 w-56 max-w-full" />
        <Skeleton className="h-6 w-64 max-w-full" />
      </div>
      <Sheaf counts={{ coming: 0, maybe: 0, declined: 0, waiting: 24 }} label="" className="sheaf-loading mx-auto max-w-[19rem] md:max-w-none" />
    </Busy>
  );
}

/** Stands in for `FamilyList`. */
function FamilyRowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="grid divide-y divide-border">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 py-3.5 sm:gap-4">
          <Skeleton className="mx-auto h-9 w-14" />
          <div className="grid gap-2">
            <Skeleton className={cn("h-5", i % 2 ? "w-40" : "w-32")} />
            <Skeleton className="h-4 w-44 max-w-full" />
          </div>
          <Skeleton className="h-4 w-14" />
        </div>
      ))}
    </div>
  );
}

/** Stands in for `ReplyBoard`: the count on its field, then the families. */
export function RepliesSkeleton() {
  return (
    <div className="grid gap-x-12 gap-y-8 rounded-xl bg-surface px-5 py-7 shadow-rest md:px-10 md:py-10 lg:grid-cols-[5fr_6fr]">
      <Busy label="Loading replies" className="grid content-center gap-6">
        <Sheaf counts={{ coming: 0, maybe: 0, declined: 0, waiting: 24 }} label="" className="sheaf-loading mx-auto max-w-[19rem]" />
        <Skeleton className="h-14 w-56" />
        <Skeleton className="h-6 w-64 max-w-full" />
      </Busy>
      <div>
        <Skeleton className="mb-3 h-7 w-28" />
        <FamilyRowsSkeleton />
      </div>
    </div>
  );
}

/** Home: the next wedding's card, names and answers, over the whole window. */
export function HomeSkeleton() {
  return (
    <Busy label="Loading your next wedding" className="flood -mb-16 grid min-h-[calc(100svh-var(--header-h)-0.5rem)] items-center gap-x-16 gap-y-7 pb-10 [--field:var(--sunken)] max-md:content-center md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Skeleton className="aspect-[9/16] w-[min(46vw,11.5rem,23svh)] justify-self-center rounded-none md:w-[min(100%,22rem,40svh)] md:justify-self-end" />
      <div className="grid justify-items-center gap-6 md:justify-items-start">
        <Skeleton className="h-16 w-96 max-w-full" />
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-20 w-48" />
        <Skeleton className="h-17 w-full max-w-[26rem] rounded-xl" />
      </div>
    </Busy>
  );
}

/** Stands in for the invitation stage: the card in front, its names and the actions. */
export function TilesSkeleton() {
  return (
    <Busy label="Loading invitations" className="flood grid justify-items-center gap-6 pb-16 [--field:var(--sunken)]">
      <Skeleton className="aspect-[9/16] h-[clamp(19rem,46svh,30rem)] rounded-none" />
      <Skeleton className="h-12 w-72 max-w-full" />
      <Skeleton className="h-17 w-full max-w-[26rem] rounded-xl" />
    </Busy>
  );
}

/** An invitation's desk before its card is known: the side with its tabs, and the page beside it. */
function WorkspaceSkeleton({ children }: { children: ReactNode }) {
  return (
    <div className="flood grid grid-cols-[minmax(0,1fr)] items-start gap-x-8 gap-y-5 [--field:var(--sunken)] before:bottom-auto before:h-[34rem] md:before:h-[36rem] lg:grid-cols-[16.5rem_minmax(0,1fr)] xl:gap-x-10">
      <div className="grid gap-5 lg:justify-items-center lg:pt-3">
        <Skeleton className="aspect-[9/16] w-16 rounded-none lg:w-[min(8.5rem,17svh)]" />
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-14 w-full rounded-xl lg:h-96" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-7 lg:pt-3">
        <Skeleton className="h-12 w-64 max-w-full lg:mt-14" />
        {children}
      </div>
    </div>
  );
}

/** Stands in for the guest list: the sheaf, the add bar and the families. */
export function GuestRowsSkeleton() {
  return (
    <Busy label="Loading guests" className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="rounded-xl bg-surface px-5 py-6 shadow-rest md:px-8">
        <ReplyCountSkeleton />
      </div>
      <Skeleton className="h-36 rounded-xl" />
      <Skeleton className="h-12" />
      <div className="divide-y divide-border rounded-xl bg-surface px-4 shadow-rest">
        <FamilyRowsSkeleton rows={6} />
      </div>
    </Busy>
  );
}

/** The card editor: its bar, the card and the options. It covers the app's own bars, as the editor does. */
export function EditorSkeleton() {
  return (
    <Busy label="Loading card" className="fixed inset-0 z-(--z-overlay) flex flex-col bg-background">
      <div className="flex shrink-0 items-center gap-3 px-3 py-2">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="mr-auto h-5 w-32" />
        <Skeleton className="h-11 w-20" />
      </div>
      <div className="flex min-h-0 flex-1 max-md:flex-col">
        <div className="grid min-h-0 flex-1 place-items-center p-4 [container-type:size] md:p-8">
          <Skeleton className="aspect-[9/16] w-[min(100cqw,56.25cqh)] rounded-none" />
        </div>
        <div className="grid shrink-0 content-start gap-3 bg-surface p-4 max-md:h-18 max-md:grid-cols-4 md:mb-4 md:mr-4 md:w-[25rem] md:rounded-xl md:shadow-rest">
          {Array.from({ length: 9 }, (_, i) => (
            <Skeleton key={i} className={cn("h-10", i > 3 && "max-md:hidden")} />
          ))}
        </div>
      </div>
    </Busy>
  );
}

/** The print workspace: the paper on the left, its settings on the right. */
export function PrintSkeleton() {
  return (
    <Busy label="Loading the print preview" className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,24rem)] lg:gap-10">
      <div className="grid h-[min(60vh,40rem)] place-items-center rounded-lg bg-sunken p-6 lg:h-[min(72vh,52rem)]">
        <div className="aspect-[148/210] h-full bg-surface shadow-overlay" />
      </div>
      <div className="grid gap-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full" />
          </div>
        ))}
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </Busy>
  );
}

/** Four posters in a row: the gallery and the design picker. */
function PostersSkeleton() {
  return (
    <Busy label="Loading designs" className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-8 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="grid content-start gap-3">
          <Skeleton className="aspect-[9/16] w-full rounded-none" />
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-4 w-full" />
        </div>
      ))}
    </Busy>
  );
}

function TitleAnd({ children, line = true }: { children: ReactNode; line?: boolean }) {
  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <Skeleton className={cn(TITLE, "w-64")} />
        {line ? <Skeleton className="h-6 w-80 max-w-full" /> : null}
      </div>
      {children}
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <Busy label="Loading your profile" className="grid grid-cols-[minmax(0,1fr)]">
      <div className="flood grid justify-items-center gap-5 pb-28 pt-4 [--field:var(--sunken)] md:justify-items-start md:pb-36 md:pt-8">
        <Skeleton className="size-28 rounded-full" />
        <Skeleton className="h-12 w-64 max-w-full" />
        <Skeleton className="h-5 w-48 max-w-full" />
      </div>
      <div className={cn(LAID_OVER, "grid gap-x-14 gap-y-10 rounded-xl bg-surface px-5 py-8 shadow-rest md:px-10 md:py-10 lg:grid-cols-2")}>
        {[0, 1].map((i) => (
          <div key={i} className="grid content-start gap-4">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-24 w-full" />
          </div>
        ))}
      </div>
    </Busy>
  );
}

function DesignSkeleton() {
  return (
    <Busy label="Loading design">
      <Skeleton className="mx-auto my-3 h-6 w-full max-w-xl" />
      <div className="mt-6 grid items-center justify-items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-x-12">
        <div className="grid w-full max-w-sm justify-items-center gap-6 lg:justify-self-end">
          <Skeleton className="h-24 w-72 max-w-full" />
          <Skeleton className="h-12 w-72 max-w-full" />
        </div>
        <Skeleton className="aspect-[390/780] w-[min(calc(100vw-2*var(--gutter)),calc((100svh-15rem)/2),24rem)] min-w-64 rounded-none" />
        <div className="grid w-full max-w-sm gap-6 lg:justify-self-start">
          <Skeleton className="h-20 w-72 max-w-full" />
          <Skeleton className="h-12 w-72 max-w-full" />
        </div>
      </div>
    </Busy>
  );
}

/** Picks the loading state that matches the page being opened. The router shows it while a route loads. */
export function PageSkeleton() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path === "/") {
    return (
      <div className="grid gap-8 md:gap-10">
        <Skeleton className="h-7 w-28" />
        <HomeSkeleton />
      </div>
    );
  }
  if (path === "/invitations" || path === "/invitations/") {
    return (
      <TitleAnd line={false}>
        <TilesSkeleton />
      </TitleAnd>
    );
  }
  if (path === "/invitations/new" || path === "/designs" || path === "/designs/") {
    return (
      <TitleAnd>
        <PostersSkeleton />
      </TitleAnd>
    );
  }
  if (path.startsWith("/designs/")) return <DesignSkeleton />;
  if (path.startsWith("/profile")) return <ProfileSkeleton />;
  if (path.endsWith("/edit")) return <EditorSkeleton />;
  const sheet = (page: ReactNode) => <div className="rounded-xl bg-surface p-6 shadow-rest md:p-8">{page}</div>;
  return (
    <WorkspaceSkeleton>
      {path.endsWith("/guests") ? <GuestRowsSkeleton /> : path.endsWith("/arrangements") ? sheet(<ArrangementsSkeleton />) : path.endsWith("/print") ? sheet(<PrintSkeleton />) : <RepliesSkeleton />}
    </WorkspaceSkeleton>
  );
}

/** `PageSkeleton` for pages that bring their own shell: the same column, clear of the nav. */
export function PublicPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-(--content-max) px-(--gutter) pt-[calc(var(--header-h)+0.5rem)]">
      <PageSkeleton />
    </div>
  );
}

/** Stands in for a guest card while the invitation loads: a full screen with the floating buttons. */
export function GuestSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading your invitation" className="relative grid h-svh place-items-center overflow-hidden">
      <div className="grid w-full max-w-md justify-items-center gap-5 px-8">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-5 w-64 max-w-full" />
        <Skeleton className="h-5 w-52 max-w-full" />
        <Skeleton className="mt-8 h-16 w-72 max-w-full" />
        <Skeleton className="h-16 w-64 max-w-full" />
        <Skeleton className="mt-8 h-8 w-56 max-w-full" />
      </div>
      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-3 px-4 pb-4">
        <Skeleton className="h-[3.75rem] w-full max-w-[26rem] rounded-full" />
        <Skeleton className="size-[3.75rem] shrink-0 rounded-full" />
      </div>
    </div>
  );
}

/** Sign-in while it checks your session: the same two halves. */
export function LoginSkeleton() {
  return (
    <div className="grid min-h-svh md:grid-cols-2">
      <Busy label="Loading sign in" className="grid content-center justify-items-start gap-8 px-6 py-12 md:px-14 lg:px-24">
        <Skeleton className="h-8 w-32" />
        <div className="grid w-full max-w-md gap-3">
          <Skeleton className="h-[clamp(2.5rem,5.5vw,4.5rem)] w-full" />
          <Skeleton className="h-[clamp(2.5rem,5.5vw,4.5rem)] w-3/4" />
          <Skeleton className="mt-2 h-6 w-full" />
        </div>
        <div className="grid w-full max-w-sm gap-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </Busy>
      <div aria-hidden className="relative hidden overflow-hidden bg-young md:block">
        <HeroSheaf className="absolute bottom-[-4vw] left-1/2 w-[max(62vw,90svh)] -translate-x-1/2" />
      </div>
    </div>
  );
}
