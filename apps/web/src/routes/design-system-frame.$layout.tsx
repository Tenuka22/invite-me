import { TooltipProvider } from "@invite-me/ui/components";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import { DashboardComposition, MobileComposition } from "@/components/design-system/compositions";

/**
 * One device composition of the design system, rendered alone so the style guide can show it inside
 * an iframe of the device's width (media queries then respond to that width). Sample content only.
 */
export const Route = createFileRoute("/design-system-frame/$layout")({
  validateSearch: (s: Record<string, unknown>) => ({ theme: s.theme === "dark" ? ("dark" as const) : ("light" as const) }),
  head: () => ({ meta: [{ title: "Design system frame · InviteMe" }, { name: "robots", content: "noindex" }] }),
  component: Frame,
});

function Frame() {
  const { layout } = Route.useParams();
  const { theme } = Route.useSearch();
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    return () => document.documentElement.classList.remove("dark");
  }, [theme]);
  return (
    <TooltipProvider>
      {layout === "mobile" ? <MobileComposition /> : <DashboardComposition rail={layout === "tablet"} />}
    </TooltipProvider>
  );
}
