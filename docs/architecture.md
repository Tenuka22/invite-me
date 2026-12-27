# Architecture

This page describes how the parts of invite-me fit together. For setup, see
[getting-started.md](getting-started.md). For deployment, see [deployment.md](deployment.md).

## Overview

```
Browser (host or guest)
   |
   |  apps/web  (TanStack Start, served by the web origin)
   |     - host screens under /_auth, card editor, print
   |     - guest pages under /i/<clientId>/<partyId>.<secret>
   |     - preview and print sheets
   |
   |  HTTPS, cookies (SameSite=None; Secure; HttpOnly)
   v
apps/server  (Hono on a Cloudflare Worker)
   |- /rpc/*          oRPC routers from packages/api
   |- /api/auth/*     Better-Auth (packages/auth)
   |- /api/methods    which sign-in providers are on
   |- /api-reference  generated API docs, on localhost only
   |
   |- D1 database (packages/db, Drizzle)
```

## Packages and apps

| Path | Role |
|---|---|
| `apps/web` | The web app. File-based routes in `src/routes/`, presets in `src/presets/`, components in `src/components/`, the oRPC client in `src/utils/orpc.ts`. |
| `apps/server` | The Worker entry point (`src/index.ts`), the CSRF check and service setup (`src/services.ts`). |
| `packages/api` | oRPC routers in `src/routers/` (`invitations`, `parties`, `meter`, `invite` for guests) and the invitation logic in `src/invites/`. |
| `packages/auth` | Better-Auth setup: session settings and which social providers are on. |
| `packages/db` | Drizzle schema in `src/schema/` (`auth`, `invites`) and D1 migrations in `src/migrations/`. |
| `packages/ui` | Design tokens in `src/styles/globals.css` and the component library in `src/components/`. Import with `@invite-me/ui/components/<name>`. |
| `packages/infra` | Alchemy stack (`alchemy.run.ts`): the D1 database, the server Worker and the web app. `stacks/github.ts` is a one-off helper that creates the CI token. |

## Data model

The database has these tables (`packages/db/src/schema/`):

- **Auth:** `user`, `session`, `account`, `verification`, `passkey` (from Better-Auth).
- **Invitations:** `client` (one per host account), `event` (one per wedding card), `party`
  (a guest group with seats, a reply and a share state), `event_admin` (the partners who manage it with its owner),
  `rate_limits` (fixed-window counters for the rate limiter).

The card itself is stored as JSON on the event. Its shape is `cardSchema` in
`packages/api/src/invites/card.ts`. The API stores the card and validates it. The preset validates
its own look options.

## Guest links

A guest link has the form:

```
/i/<clientId>/<partyId>.<secret>
```

- The **secret** is `HMAC-SHA256(INVITE_LINK_KEY, "<clientId>:<partyId>")`, encoded as base64url
  (`deriveLinkSecret` in `packages/api/src/invites/token.ts`).
- The secret is **not stored**. The server recomputes it on each request and compares it in constant time.
  This means the database never holds a guest's secret, and any link can be rebuilt from the party ID.
- **Revoking** a party marks it in the database, so its link stops resolving. The page then shows a
  generic "not available" message. Bad links look the same, so a visitor cannot tell a revoked link
  from a wrong one.
- **Rotating** `INVITE_LINK_KEY` makes every link ever sent invalid. Do not change it casually.

### Rate limits

A call over its limit gets a 429 that says how long to wait.

| What | Counted by | Per minute |
|---|---|---|
| Guest calls: resolve a link, record an open, reply (each counted apart) | IP address | 240 |
| The same guest calls | guest link | 30 |
| Changes by a signed-in host | user | 120 |
| Map link lookups | user | 20 |
| Sign-in requests | IP address | 30 |

These use an in-memory window in each isolate and then a Workers rate limiting binding, so they write nothing
to D1. Binding counts are approximate and kept separately in each Cloudflare location. Emailed sign-in codes
are the exception: they are counted in D1 (`rate_limits`), where the bucket key is a SHA-256 hash.

## Requests and caching

- Queries started together travel as one oRPC batch request.
- A guest page's invitation is read while the server makes the page, through a service binding from the web
  Worker to the API Worker, and travels inside the HTML.
- Host pages load their data in the browser: the session cookie belongs to the API origin, so the web Worker
  cannot see it.
- Pages and API responses that depend on who is asking are `private, no-store`. Built assets are served
  without running a Worker and are cached for a year.

## Sessions and CSRF

- Sessions use Better-Auth cookies (`SameSite=None; Secure; HttpOnly`). Sessions last 30 days, and the
  expiry slides once a day. A signed cookie cache holds the session for five minutes.
- Cookies are sent cross-site, so the server checks the `Origin` header on every non-GET request
  under `/rpc/*` and `/api/*`. The origin must equal `CORS_ORIGIN`, or the request gets a 403.

## Sign-in

Sign-in uses Google and GitHub through Better-Auth. A provider is enabled only when both its client ID and
secret are set. `GET /api/methods` returns which providers are on, so the login page shows only those.

Signing in with a second provider opens the same account when both have confirmed the same email address. A provider
with another address can only be connected from the profile, by someone already signed in. No provider is listed as
trusted, because that would skip the confirmed-address check and let a stranger claim an account.

Email sign-in sends a six-digit code through [Resend](https://resend.com) and is on when `RESEND_API_KEY` and
`EMAIL_FROM` are set. On localhost it is always on and prints the code in the server log. Codes last 10 minutes,
allow three tries, and are limited to three per address every 10 minutes.

## Who can manage an invitation

An invitation is stored under its owner's `client` row. `event_admin` lists the partners the owner let in. Every host
procedure goes through `accessInvitation` or `accessParty` in `packages/api/src/invites/partners.ts`, which answer
"not found" to anyone else. A partner link stores only the hash of its secret, works once and expires after 7 days.
`event.rev` goes up on every save, so a save based on an older card is refused instead of overwriting.

## Printing and PDF

- **Browser print.** The host's print screen opens `/print-sheet#<base64url job>` in a hidden iframe.
  The page prints when `body[data-ready]` is set.
- **PDF.** Made in the host's browser (`apps/web/src/lib/print-pdf.ts`). A hidden card at the paper's real size takes each
  guest in turn and draws itself at 300 dpi; `lib/pdf.ts` writes the pictures as pages, with trim and bleed boxes and
  vector cut marks. The text in the file is a picture, so it can't be selected.

## Designs (presets)

Each guest design is a preset. The preset ids are in `packages/api/src/invites/card.ts`, and the
web app renders them. See [presets.md](presets.md).
