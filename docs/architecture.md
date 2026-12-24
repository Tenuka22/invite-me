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
   |- /api-reference  generated API docs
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
  (a guest group with seats, a reply and a share state), `event_admin` (co-host table, no API yet),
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

Guest link resolution and RSVP are limited per IP address per minute (`packages/api/src/routers/guest.ts`):

| Action | Limit |
|---|---|
| Resolve a link | 240 requests per minute |
| RSVP | 60 requests per minute |

The counter lives in D1 (`rate_limits`). The bucket key is a SHA-256 hash of the action and the IP.
A venue's shared Wi-Fi can hit these limits in a short burst.

## Sessions and CSRF

- Sessions use Better-Auth cookies (`SameSite=None; Secure; HttpOnly`). Sessions last 30 days, and the
  expiry slides once a day. A signed cookie cache holds the session for five minutes.
- Cookies are sent cross-site, so the server checks the `Origin` header on every non-GET request
  under `/rpc/*` and `/api/*`. The origin must equal `CORS_ORIGIN`, or the request gets a 403.

## Sign-in

Sign-in uses Google and GitHub through Better-Auth. A provider is enabled only when both its client ID and
secret are set. `GET /api/methods` returns which providers are on, so the login page shows only those.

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
