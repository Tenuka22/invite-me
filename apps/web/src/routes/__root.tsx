import { useEffect, useState } from "react";
import { Toaster } from "@invite-me/ui/components/toast";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { HeadContent, Outlet, Scripts, createRootRouteWithContext, useRouterState } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

import { ENV } from "@/env.public";
import type { orpc } from "@/utils/orpc";

import appCss from "../index.css?url";

export interface RouterAppContext {
  orpc: typeof orpc;
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterAppContext>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Invite Me" },
      { name: "description", content: "Wedding invitations with a private link for every guest." },
      { name: "theme-color", content: "#12392a" },
    ],
    links: [
      // Open the API connection (TLS included) while the stylesheet and script download.
      { rel: "preconnect", href: ENV.VITE_SERVER_URL, crossOrigin: "use-credentials" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),

  component: RootDocument,
});

const THEME_BOOT = `try{var p=location.pathname;if(!/^\\/(i|print-sheet|preview|prototype)(\\/|$)/.test(p)){var t=localStorage.getItem("invite.theme");if(t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}}catch(e){}`;

function RootDocument() {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        {/* Paint the host's chosen theme before first paint (no light flash). Guest, print and preview pages stay light. */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static inline script, no user input
          dangerouslySetInnerHTML={{ __html: THEME_BOOT }}
        />
      </head>
      <body>
        <NavigationPending />
        <Outlet />
        <Toaster />
        {import.meta.env.DEV ? <Devtools /> : null}
        <Scripts />
      </body>
    </html>
  );
}

/** A thin line at the top while the next page is on its way. A quick change of page shows nothing. */
function NavigationPending() {
  const pending = useRouterState({ select: (state) => state.status === "pending" });
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), 200);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending]);
  return (
    <div role="status" className="print:hidden">
      {slow ? (
        <>
          <span aria-hidden className="fixed inset-x-0 top-0 z-(--z-toast) h-[3px] animate-pulse bg-primary motion-reduce:animate-none" />
          <span className="sr-only">Loading the page</span>
        </>
      ) : null}
    </div>
  );
}

/** Dev-only. Hidden unless the URL has ?devtools, so the buttons never cover the app's own. */
function Devtools() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(new URLSearchParams(window.location.search).has("devtools")), []);
  if (!on) return null;
  return (
    <>
      <TanStackRouterDevtools position="bottom-left" />
      <ReactQueryDevtools position="bottom" buttonPosition="bottom-right" />
    </>
  );
}
