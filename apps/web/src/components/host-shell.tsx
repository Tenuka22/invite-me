import { BottomNav, BottomNavAction, BottomNavItem, NavAction, NavBar, NavLink, Skeleton, TooltipProvider } from "@invite-me/ui/components";
import { Link, useRouterState } from "@tanstack/react-router";
import { Home, LogIn, Mail, Palette, Plus, Search, ShieldCheck, User } from "lucide-react";
import { MotionConfig } from "motion/react";
import { type ReactNode, createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import { BrandMark } from "@/components/betel";
import { applyTheme, getTheme } from "@/lib/theme";
import { useAccount } from "@/lib/account";
import { PersonAvatar } from "@/components/person-avatar";
import { type SessionResponse, getSession } from "@/lib/auth-client";
import { HostPalette } from "@/components/host-palette";
import { NewInvitationDialog } from "@/components/new-invitation-dialog";

type Tab = "home" | "designs" | "invitations" | "profile" | "admin";

function activeTab(pathname: string): Tab | null {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/designs")) return "designs";
  if (pathname.startsWith("/invitations")) return "invitations";
  if (pathname.startsWith("/profile")) return "profile";
  if (pathname.startsWith("/admin")) return "admin";
  return null;
}

type Shell = { openNew: () => void; setFlowOn: (on: boolean) => void; setFull: (on: boolean) => void; slot: HTMLElement | null };
const ShellContext = createContext<Shell>({ openNew: () => {}, setFlowOn: () => {}, setFull: () => {}, slot: null });
/** Opens the "New invitation" dialog from anywhere inside the shell. */
export function useNewInvitation() {
  return useContext(ShellContext).openNew;
}

/**
 * Actions for a focused task (edit card, new invitation). Rendering this docks the actions at the
 * bottom on every size; the shell pads the page to match.
 */
export function FlowBar({ children }: { children: ReactNode }) {
  const { setFlowOn, slot } = useContext(ShellContext);
  useEffect(() => {
    setFlowOn(true);
    return () => setFlowOn(false);
  }, [setFlowOn]);
  return slot ? createPortal(children, slot) : null;
}

/** Gives the page the whole window, without the app's own bars, for as long as it is mounted (the card editor). */
export function useFullScreen() {
  const { setFull } = useContext(ShellContext);
  useLayoutEffect(() => {
    setFull(true);
    return () => setFull(false);
  }, [setFull]);
}

/** The signed-in host's own face for the Profile tab; the plain icon stands in until the session is known. */
function useHostFace(signedIn: boolean, size: number) {
  const [host, setHost] = useState<{ name: string; image?: string | null } | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    void getSession()
      .then((r: SessionResponse) => live && r.data && setHost({ name: r.data.user.email || r.data.user.name, image: r.data.user.image }))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [signedIn]);
  return host ? <PersonAvatar name={host.name} src={host.image} size={size} className="shrink-0" /> : undefined;
}

const ACTION_BAR = "calc(4.5rem + env(safe-area-inset-bottom))";

const SKIP = (
  <a
    href="#main"
    className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-(--z-toast) focus:rounded-full focus:bg-surface-raised focus:px-4 focus:py-3 focus:shadow-overlay"
  >
    Skip to content
  </a>
);

/** The brand mark as the nav's first item: a round link home. */
function NavBrand() {
  return (
    <Link to="/" aria-label="Invite Me home" className="grid size-10 shrink-0 place-items-center rounded-full text-text hover:bg-sunken">
      <BrandMark className="size-6" />
    </Link>
  );
}

/**
 * The one layout shell: a single centred nav pill at the top, on every size and every screen, and
 * the page below it. No sidebar, no tab bar. It owns the docked flow bar and publishes
 * `--bottom-bar-h` so toasts and pages clear it. `bleed` lets the landing page run its colour bands
 * edge to edge under the nav.
 */
export function HostShell({ children, signedIn = true, bleed = false }: { children: ReactNode; signedIn?: boolean; bleed?: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = activeTab(pathname);
  const [newOpen, setNewOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [flowOn, setFlowOn] = useState(false);
  const [full, setFull] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const shell = useMemo(() => ({ openNew: () => setNewOpen(true), setFlowOn, setFull, slot }), [slot]);
  const face = useHostFace(signedIn, 26);
  const { data: account, isPending: waiting } = useAccount({ enabled: signedIn });
  const canCreate = account?.canCreate === true;
  useEffect(() => applyTheme(getTheme()), []);

  useLayoutEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--bottom-bar-h", flowOn ? ACTION_BAR : "0px");
    if (signedIn && !flowOn && !full) root.setProperty("--tabbar-h", "var(--tabbar-on)");
    return () => {
      root.removeProperty("--bottom-bar-h");
      root.removeProperty("--tabbar-h");
    };
  }, [flowOn, full, signedIn]);

  const main = (
    <main
      id="main"
      tabIndex={-1}
      className={
        bleed
          ? "w-full flex-1 outline-none"
          : "mx-auto w-full max-w-(--content-max) flex-1 px-(--gutter) pt-[calc(var(--header-h)+0.5rem)] outline-none print:max-w-none print:p-0 " +
            (signedIn ? "max-md:pt-6 " : "") +
            (flowOn ? "pb-[calc(var(--bottom-bar-h)+2rem)]" : signedIn ? "pb-16 max-md:pb-[calc(6rem+env(safe-area-inset-bottom))]" : "pb-16")
      }
    >
      {children}
    </main>
  );

  if (!signedIn) {
    return (
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <div className="flex min-h-dvh flex-col overflow-x-clip">
            {SKIP}
            <NavBar>
              <NavBrand />
              <NavLink label="Designs" icon={Palette} active={active === "designs"} render={<Link to="/designs" />} />
              <NavLink label="Sign in" icon={LogIn} tone="primary" render={<Link to="/login" />} />
            </NavBar>
            {main}
          </div>
        </TooltipProvider>
      </MotionConfig>
    );
  }

  return (
    <ShellContext.Provider value={shell}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          {/* Phones have the tab bar instead of the pill, so nothing covers the top. */}
          <div className="flex min-h-dvh flex-col overflow-x-clip max-md:[--header-h:0.5rem]">
            {SKIP}
            {full ? null : <NavBar className="max-md:hidden">
              <NavBrand />
              <NavLink label="Home" icon={Home} active={active === "home"} render={<Link to="/" />} />
              <NavLink label="Invitations" icon={Mail} active={active === "invitations"} render={<Link to="/invitations" />} />
              <NavLink label="Designs" icon={Palette} active={active === "designs"} render={<Link to="/designs" />} />
              {account?.admin ? <NavLink label="Admin" icon={ShieldCheck} active={active === "admin"} render={<Link to="/admin" />} /> : null}
              <NavLink label="Profile" icon={User} leading={face} active={active === "profile"} render={<Link to="/profile" />} />
              <NavLink label="Search" icon={Search} aria-keyshortcuts="Control+K Meta+K" title="Search (Ctrl K)" render={<button type="button" onClick={() => setPaletteOpen(true)} />} />
              {canCreate ? <NavAction label="New" icon={Plus} onClick={() => setNewOpen(true)} /> : waiting ? <Skeleton className="h-10 w-[5.625rem] shrink-0 rounded-full" /> : null}
            </NavBar>}
            {main}
          </div>

          {flowOn || full ? null : (
            <BottomNav>
              <BottomNavItem label="Home" icon={Home} active={active === "home"} render={<Link to="/" />} />
              <BottomNavItem label="Invites" icon={Mail} active={active === "invitations"} render={<Link to="/invitations" />} />
              {canCreate ? <BottomNavAction label="New invitation" icon={Plus} onClick={() => setNewOpen(true)} /> : waiting ? <Skeleton className="size-12 shrink-0 rounded-full" /> : null}
              {account?.admin ? <BottomNavItem label="Admin" icon={ShieldCheck} active={active === "admin"} render={<Link to="/admin" />} /> : null}
              <BottomNavItem label="Profile" icon={User} leading={face} active={active === "profile"} render={<Link to="/profile" />} />
            </BottomNav>
          )}
          {flowOn ? (
            <div className="fixed inset-x-0 bottom-0 z-(--z-nav) border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] print:hidden">
              <div ref={setSlot} className="mx-auto flex h-[4.5rem] w-full max-w-(--content-max) items-center justify-between gap-3 px-(--gutter)" />
            </div>
          ) : null}
          <NewInvitationDialog open={newOpen} onOpenChange={setNewOpen} signedIn={signedIn} />
          <HostPalette open={paletteOpen} onOpenChange={setPaletteOpen} onNew={canCreate ? () => setNewOpen(true) : undefined} />
        </TooltipProvider>
      </MotionConfig>
    </ShellContext.Provider>
  );
}
