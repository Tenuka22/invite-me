import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import { startAnalytics, syncRecording } from "@/lib/analytics";

/** Starts PostHog after hydration and keeps session recording off the secret-link pages as the route changes. */
export function Analytics() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => startAnalytics(), []);
  useEffect(() => syncRecording(pathname), [pathname]);
  return null;
}
