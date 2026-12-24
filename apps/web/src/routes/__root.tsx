import { useEffect, useState } from "react";
import { Toaster } from "@invite-me/ui/components/toast";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { HeadContent, Outlet, Scripts, createRootRouteWithContext, useRouterState } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

import { Analytics } from "@/components/analytics";
import { ENV } from "@/env.public";
import { HOME_DESCRIPTION, HOME_TITLE, SITE_NAME, ogImage } from "@/lib/seo";
import type { orpc } from "@/utils/orpc";

import appCss from "../index.css?url";

export interface RouterAppContext {
  orpc: typeof orpc;
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterAppContext>()({
  // Fallback share card for routes that set no head of their own; pageHead and privateLinkHead override these.
  head: () => {
    const picture = ogImage("home");
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: SITE_NAME },
        { name: "description", content: HOME_DESCRIPTION },
        { name: "theme-color", content: "#12392a" },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: SITE_NAME },
        { property: "og:locale", content: "en_LK" },
        { property: "og:title", content: HOME_TITLE },
        { property: "og:description", content: HOME_DESCRIPTION },
        { property: "og:image", content: picture },
        { property: "og:image:secure_url", content: picture },
        { property: "og:image:type", content: "image/jpeg" },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: SITE_NAME },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: picture },
        { name: "twitter:image:alt", content: SITE_NAME },
      ],
      links: [
        // Open the API connection (TLS included) while the stylesheet and script download.
        { rel: "preconnect", href: ENV.VITE_SERVER_URL, crossOrigin: "use-credentials" },
        { rel: "stylesheet", href: appCss },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "manifest", href: "/manifest.webmanifest" },
      ],
    };
  },

  // Dynamic SSR responses bypass _headers, so set the same baseline here.
  headers: () => ({
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
    "Content-Security-Policy": "frame-ancestors 'self'; base-uri 'none'",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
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
        <Analytics />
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
