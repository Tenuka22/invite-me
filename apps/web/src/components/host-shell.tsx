import {
  BottomTabBar,
  Sidebar,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  TabBarAction,
  TabBarItem,
  TooltipProvider,
  TopBar,
  buttonStyles,
} from "@invite-me/ui/components";
import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Mail, Plus, User, UserPlus } from "lucide-react";
import { MotionConfig } from "motion/react";
import { type ReactNode, createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import { Brand, BrandMark } from "@/components/brand";
import { applyTheme, getTheme } from "@/lib/theme";
import { NewInvitationDialog } from "@/components/new-invitation-dialog";

type Tab = "home" | "invitations" | "profile";

function activeTab(pathname: string): Tab | null {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/invitations")) return "invitations";
  if (pathname.startsWith("/profile")) return "profile";
  return null;
}

const NAV = [
  { tab: "home", to: "/", label: "Home", Icon: Home },
  { tab: "invitations", to: "/invitations", label: "Invitations", Icon: Mail },
] as const;

type Shell = { openNew: () => void; setFlowOn: (on: boolean) => void; slot: HTMLElement | null };
const ShellContext = createContext<Shell>({ openNew: () => {}, setFlowOn: () => {}, slot: null });
/** Opens the "New invitation" dialog from anywhere inside the shell. */
export function useNewInvitation() {
  return useContext(ShellContext).openNew;
}

/**
 * Actions for a focused task (edit card, new invitation). Rendering this hides the phone tab bar and
 * docks the actions at the bottom on every size; the shell pads the page to match.
 */
export function FlowBar({ children }: { children: ReactNode }) {
  const { setFlowOn, slot } = useContext(ShellContext);
  useEffect(() => {
    setFlowOn(true);
    return () => setFlowOn(false);
  }, [setFlowOn]);
  return slot ? createPortal(children, slot) : null;
}

const ACTION_BAR = "calc(4.5rem + env(safe-area-inset-bottom))";

/**
 * The one layout shell, three layouts from one IA:
 * - phones: top bar with the brand, a bottom tab bar with a centred Create;
 * - tablets: an icon rail and a top bar;
 * - desktops: the full sidebar and a top bar with the primary "New invitation".
 * It owns every fixed bar and publishes `--bottom-bar-h` so toasts and pages clear them.
 */
export function HostShell({ children, signedIn = true }: { children: ReactNode; signedIn?: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = activeTab(pathname);
  const [newOpen, setNewOpen] = useState(false);
  const [flowOn, setFlowOn] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const shell = useMemo(() => ({ openNew: () => setNewOpen(true), setFlowOn, slot }), [slot]);
  useEffect(() => applyTheme(getTheme()), []);

  useLayoutEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--bottom-bar-h", flowOn ? ACTION_BAR : "0px");
    return () => {
      root.removeProperty("--bottom-bar-h");
    };
  }, [flowOn]);

  const skip = (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-(--z-toast) focus:rounded-md focus:bg-surface-raised focus:px-4 focus:py-3 focus:shadow-overlay"
    >
      Skip to content
    </a>
  );

  if (!signedIn) {
    return (
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <div className="flex min-h-dvh flex-col">
            {skip}
            <TopBar
              start={<Brand />}
              end={
                <Link to="/login" className={buttonStyles({ variant: "primary" })}>
                  Sign in
                </Link>
              }
            />
            <main id="main" tabIndex={-1} className="mx-auto w-full max-w-(--content-max) flex-1 px-(--gutter) pt-6 pb-16 outline-none md:pt-10">
              {children}
            </main>
          </div>
        </TooltipProvider>
      </MotionConfig>
    );
  }

  const nav = (rail: boolean) => (
    <Sidebar collapsed={rail} density={rail ? "default" : "compact"} className={rail ? "hidden md:flex lg:hidden print:hidden" : "hidden lg:flex print:hidden"}>
      <SidebarHeader>{rail ? <Link to="/" aria-label="Invite Me home" className="grid size-11 place-items-center text-text"><BrandMark /></Link> : <Brand />}</SidebarHeader>
      <SidebarGroup>
        {NAV.map(({ tab, to, label, Icon }) => (
          <SidebarItem key={tab} icon={Icon} label={label} active={active === tab} render={<Link to={to} />} />
        ))}
      </SidebarGroup>
      <SidebarGroup label="Coming next">
        <SidebarItem icon={UserPlus} label="Co-hosts" description="Coming soon" disabled />
      </SidebarGroup>
      <SidebarFooter>
        <SidebarItem icon={User} label="Profile" active={active === "profile"} render={<Link to="/profile" />} />
      </SidebarFooter>
    </Sidebar>
  );

  return (
    <ShellContext.Provider value={shell}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <div className="flex min-h-dvh">
            {skip}
            {nav(true)}
            {nav(false)}
            <div className="flex min-w-0 flex-1 flex-col">
              <TopBar
                className="print:hidden"
                start={
                  <span className="md:hidden">
                    <Brand />
                  </span>
                }
                end={
                  <button type="button" onClick={() => setNewOpen(true)} className={buttonStyles({ variant: "primary", className: "hidden md:inline-flex" })}>
                    <Plus className="size-5" strokeWidth={1.75} aria-hidden /> New invitation
                  </button>
                }
              />
              <main
                id="main"
                tabIndex={-1}
                className={
                  "mx-auto w-full max-w-(--content-max) flex-1 px-(--gutter) pt-5 outline-none md:pt-8 print:max-w-none print:p-0 " +
                  (flowOn ? "pb-[calc(var(--bottom-bar-h)+2rem)]" : "pb-[calc(var(--tabbar-h)+2rem)] md:pb-12")
                }
              >
                {children}
              </main>
            </div>
          </div>

          {flowOn ? null : (
            <BottomTabBar label="Main" className="print:hidden">
              <TabBarItem icon={Home} label="Home" active={active === "home"} render={<Link to="/" />} />
              <TabBarItem icon={Mail} label="Invitations" active={active === "invitations"} render={<Link to="/invitations" />} />
              <TabBarAction icon={Plus} label="Create" onClick={() => setNewOpen(true)} />
              <TabBarItem icon={User} label="Profile" active={active === "profile"} render={<Link to="/profile" />} />
            </BottomTabBar>
          )}

          {flowOn ? (
            <div className="fixed inset-x-0 bottom-0 z-(--z-nav) border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:left-(--rail-w) lg:left-(--sidebar-w) print:hidden">
              <div ref={setSlot} className="mx-auto flex h-[4.5rem] w-full max-w-(--content-max) items-center justify-between gap-3 px-(--gutter)" />
            </div>
          ) : null}
          <NewInvitationDialog open={newOpen} onOpenChange={setNewOpen} signedIn={signedIn} />
        </TooltipProvider>
      </MotionConfig>
    </ShellContext.Provider>
  );
}
