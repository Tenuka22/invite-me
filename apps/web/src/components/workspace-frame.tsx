import { cn } from "@invite-me/ui/lib/utils";
import { ClipboardList, Eye, Home, type LucideIcon, Pencil, Printer, Swords, Users } from "lucide-react";
import type { ReactNode } from "react";

/** What an invitation's desk and its loading state share, so the two always stand in the same place. */

export const TABS = [
  { to: "/invitations/$id/guests", label: "Guests", icon: Users },
  { to: "/invitations/$id/overview", label: "Overview", icon: Home },
  { to: "/invitations/$id/arrangements", label: "Arrangements", icon: ClipboardList },
  { to: "/invitations/$id/print", label: "Print", icon: Printer },
  { to: "/invitations/$id/tag", label: "Family tag", icon: Swords },
] as const;

export const EDIT_TAB = { label: "Edit card", icon: Pencil };
export const PREVIEW_TAB = { label: "Preview", icon: Eye };

export const DESK = "flood desk grid grid-cols-[minmax(0,1fr)] items-start gap-x-8 transition-[--field] duration-700 before:bottom-auto lg:grid-cols-[16.5rem_minmax(0,1fr)] xl:gap-x-10 print:block print:text-black print:before:hidden";
export const DESK_SIDE = "contents lg:sticky lg:top-24 lg:grid lg:gap-5 print:hidden";
export const DESK_CARD = "flex items-center gap-4 pt-1 lg:grid lg:justify-items-center lg:gap-3 lg:pt-3 lg:text-center print:hidden";
export const DESK_CARD_WIDTH = "w-16 shrink-0 lg:w-[min(8.5rem,17svh)]";
export const DESK_NAV = "sticky top-2 z-(--z-sticky) mt-4 rounded-xl bg-surface p-1.5 text-text shadow-raised [--text-muted:color-mix(in_oklab,var(--text)_72%,transparent)] lg:static lg:mt-0 lg:shadow-rest print:hidden";
export const DESK_TABS = "relative flex overflow-x-auto [scrollbar-width:none] lg:grid lg:overflow-visible";
export const DESK_TOOLS = "shrink-0 lg:mt-1.5 lg:border-t lg:border-border lg:pt-1.5";
export const TAB = "relative flex min-h-11 w-full items-center gap-3 whitespace-nowrap rounded-lg px-3.5 text-label font-semibold no-underline outline-offset-[-2px] transition-colors duration-(--duration-fast) lg:min-h-12 lg:text-body";

export function TabFace({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <>
      <Icon className="relative size-5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="relative">{label}</span>
    </>
  );
}

/** What a tab opens: its title on the invitation's colour, then the page on a sheet over it. */
export function WorkspacePage({ title, line, action, sheet = true, children }: { title: ReactNode; line?: ReactNode; /** The one thing people come to this page to do. */ action?: ReactNode; /** Off when the page brings its own sheets. */ sheet?: boolean; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-7">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 lg:min-h-28">
        <div className="grid min-w-0 gap-1">
          <h1 className="text-balance font-ceremony text-display leading-tight tracking-[-0.02em] md:text-[3rem] md:leading-none">{title}</h1>
          {line ? <p className="opacity-85">{line}</p> : null}
        </div>
        {action}
      </header>
      <div className={cn("min-w-0 text-text [--text-muted:color-mix(in_oklab,var(--text)_72%,transparent)]", sheet && "rounded-xl bg-surface px-4 py-6 shadow-rest sm:px-6 md:p-8 print:p-0 print:shadow-none")}>{children}</div>
    </div>
  );
}
