import type { CaptureResult } from "posthog-js";
import posthog from "posthog-js";

import { ENV } from "@/env.public";

/**
 * Guest pages load no analytics (the privacy policy says so), and neither do the design previews: they are framed
 * inside other pages and would count twice.
 */
const UNTRACKED_PATH = /^\/(i|preview)\//;

/**
 * Pages whose address carries a bearer secret (a guest's private link, a host-invite link). They are
 * never recorded, and the secret is cut out of every address that is sent.
 */
const SECRET_PATH = /^\/(i\/[^/]+\/[^/?#]+|join\/[^/?#]+)/;

const SCRUBS: Array<[RegExp, string]> = [
  [/\/i\/[^/?#]+\/[^/?#]+/g, "/i/:client/:token"],
  [/\/join\/[^/?#]+/g, "/join/:token"],
];

const scrub = (value: unknown) =>
  typeof value === "string"
    ? SCRUBS.reduce((text, [from, to]) => text.replace(from, to), value)
    : value;

const ADDRESS_KEYS = [
  "$current_url",
  "$pathname",
  "$referrer",
  "$prev_pageview_pathname",
  "$prev_pageview_url",
  "$initial_referrer",
  "$session_entry_url",
  "$session_entry_pathname",
];

function beforeSend(event: CaptureResult | null): CaptureResult | null {
  // A host who opens a guest link in an already running app sends nothing from it either.
  if (!event || UNTRACKED_PATH.test(window.location.pathname)) return null;
  for (const bag of [event.properties, event.properties?.$set, event.properties?.$set_once]) {
    if (!bag) continue;
    for (const key of ADDRESS_KEYS) if (key in bag) bag[key] = scrub(bag[key]);
  }
  // Clicked links on those pages can name the secret too.
  if (event.properties?.$el_href) event.properties.$el_href = scrub(event.properties.$el_href);
  return event;
}

let started = false;

/** Starts PostHog in the browser, once. A build without a project key records nothing. */
export function startAnalytics() {
  if (started || typeof window === "undefined" || !ENV.VITE_POSTHOG_KEY) return;
  if (UNTRACKED_PATH.test(window.location.pathname)) return;
  started = true;
  posthog.init(ENV.VITE_POSTHOG_KEY, {
    api_host: ENV.VITE_POSTHOG_HOST,
    ui_host: "https://eu.posthog.com",
    // Anonymous visitors cost nothing until they sign in; hosts get a person that replays and events attach to.
    person_profiles: "identified_only",
    capture_pageview: "history_change",
    capture_pageleave: true,
    autocapture: true,
    capture_dead_clicks: true,
    capture_heatmaps: true,
    capture_exceptions: true,
    capture_performance: true,
    enable_recording_console_log: true,
    session_recording: {
      maskAllInputs: true,
      recordCrossOriginIframes: false,
      // Network bodies can carry guest names and invite secrets; keep only the request line and timing.
      maskCapturedNetworkRequestFn: (request) => ({
        ...request,
        name: String(scrub(request.name)),
      }),
    },
    before_send: beforeSend,
    loaded: (ph) => {
      if (import.meta.env.DEV) ph.debug(false);
      syncRecording(window.location.pathname);
    },
  });
}

/** An error the app caught and showed, which never reaches the browser's own error handlers. */
export function trackError(error: unknown, properties?: Record<string, unknown>) {
  if (started) posthog.captureException(error, properties);
}

/** Recording runs everywhere except pages whose address is a secret. */
export function syncRecording(pathname: string) {
  if (!started) return;
  if (SECRET_PATH.test(pathname) || UNTRACKED_PATH.test(pathname)) {
    if (posthog.sessionRecordingStarted()) posthog.stopSessionRecording();
  } else if (!posthog.sessionRecordingStarted()) {
    posthog.startSessionRecording();
  }
}

export type AnalyticsUser = { id: string; name?: string | null; email?: string | null };

/** Ties this browser, its events and its replays to the signed-in host. Replays then list them by name and email. */
export function identifyUser(user: AnalyticsUser) {
  if (!started || posthog.get_distinct_id() === user.id) return;
  posthog.identify(user.id, {
    ...(user.name ? { name: user.name } : {}),
    ...(user.email ? { email: user.email } : {}),
  });
}

export function setUserProperties(properties: Record<string, string | number | boolean | null>) {
  if (started) posthog.setPersonProperties(properties);
}

/** Signing out starts a fresh anonymous person, so the next host on this device is never merged into this one. */
export function resetAnalytics() {
  if (started) posthog.reset();
}

export function track(event: string, properties?: Record<string, unknown>) {
  if (started) posthog.capture(event, properties);
}
