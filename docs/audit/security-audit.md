# Security audit — InviteMe

> **Checked again on 27 December 2026** against the code. Fixed since: 1, 2 (a `script-src` policy is still missing), 3, 4 (PDFs are
> now made in the browser), 5 (`master` has rules, and production secrets
> are in Infisical), 6 to 12. Open: 13. The text below is as written in November.

**Date:** 27 November 2026
**Targets:** production Workers (`invite-me-web-prod`, `invite-me-server-prod`), the repository/CI, and the local development machine.
**Method:** white-box review of the server, API, auth and DB code; black-box probing of the live edge (headers, TLS, CORS, auth, error shapes, WAF response); GitHub/CI configuration checks; local host checks.
**Not run:** Cloudflare's account-level Security Center audit (WAF, Bot Fight, TLS minimum, Always Use HTTPS, Access, token scopes, D1 backups) — there is no Cloudflare API token on this machine; deploys authenticate inside GitHub Actions. Those items are listed under *Unverified* at the end.

## Summary

| # | Severity | Finding |
|---|----------|---------|
| 1 | **High** | Plain HTTP serves the whole app with `200 OK`, and no `Strict-Transport-Security` header is sent |
| 2 | **High** | No security headers at all: no CSP, no `X-Frame-Options`/`frame-ancestors`, no `X-Content-Type-Options`, no `Referrer-Policy`, no `Permissions-Policy` |
| 3 | **Medium** | Public API reference + full OpenAPI spec, and it loads Scalar JS from a CDN with no SRI (runs on the API origin, which holds the session cookie) |
| 4 | **Medium** | `/api/print-pdf` is unauthenticated-by-quota: signed-in hosts can queue headless-browser renders of up to 300 sheets with no rate limit |
| 5 | **Medium** | Public repo, unprotected `master`, auto-deploy to production on every push, long-lived Cloudflare token, no review gate |
| 6 | **Medium** | Auth endpoints have no shared rate limit; better-auth's limiter is per-isolate on Workers |
| 7 | **Medium** | Host-supplied `mapsUrl` is stored and rendered as an `href` without scheme validation |
| 8 | **Low** | `invite.recordOpen` is the only guest mutation without throttling; every call writes D1 |
| 9 | **Low** | Invitation secret travels in the URL path with no explicit `Referrer-Policy` on `/i/*` |
| 10 | **Low** | RPC responses with guest names/RSVP send no `Cache-Control: no-store` |
| 11 | **Low** | `minimatch@10.2.5` moderate DoS advisory via `nx`/`shadcn` (build-time only) |
| 12 | **Low** | CI gaps: no dependency audit, Actions pinned to tags, `allowed_actions: all`, Dependabot off |
| 13 | **Info** | No WAF/bot rules observed on the edge; obvious SQLi/XSS/traversal probes reach the app |

---

## High

### 1. No HTTPS enforcement, no HSTS

**Evidence**

```
$ curl -sS -D - -o /dev/null http://invite-me-web-prod-….workers.dev/
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Server: cloudflare
CF-RAY: a610a…
```

The cleartext response is the real app HTML (same page as HTTPS, render timestamps aside), with no `Location:` redirect. The HTTPS responses from both Workers also carry **no** `strict-transport-security` header:

```
$ curl -sS -D - -o /dev/null https://invite-me-web-prod-….workers.dev/
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
… (no strict-transport-security)
```

`workers.dev` is a shared Cloudflare hostname; no zone-level "Always Use HTTPS" or HSTS setting applies to it.

**Impact.** An attacker on the same Wi-Fi (a wedding venue is exactly this) can SSL-strip a guest link opened over `http://`, serve a modified invitation, or harvest the invitation URL. Invitation URLs are bearer capabilities: whoever sees one can read the party's name, seat, notes and RSVP and can answer for them. Login cookies are `Secure`, so they are not sent over HTTP — the risk is to guest links and page integrity, not session theft.

**Fix.** Put the app on a custom domain on Cloudflare, enable **Always Use HTTPS** + **HSTS** (max-age ≥ 6 months, includeSubDomains, preload once stable), and set the zone's minimum TLS to 1.2. If staying on `workers.dev`, add a redirect + HSTS header in the Worker (the redirect alone does not stop a first-request downgrade).

### 2. No security headers

**Evidence** — the complete header set on `/`, `/i/<id>/<token>`, asset responses and 404s:

```
Date / Content-Type / Transfer-Encoding / Connection / Report-To / Nel / Server: cloudflare / CF-RAY / alt-svc
```

Missing: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`.

**Impact.**

- **Clickjacking.** The authenticated host dashboard can be framed. Because the auth cookie is `SameSite=None` (required: `*.workers.dev` subdomains are separate sites), a framed dashboard stays signed in — an attacker page can overlay it and get a host to click *Revoke link*, *Delete invitation* or *Add guest*.
- **No CSP.** There is no second line of defence if an injection is ever found in preset/print rendering. React escapes today, and no `dangerouslySetInnerHTML`/`eval` exists in the code, so this is hardening rather than an open hole.
- **MIME sniffing / referrer / feature leakage** are unmitigated defaults.

**Fix.** Add a response-header layer (Worker wrapper or the framework's header hook):

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-…'; style-src 'self' 'unsafe-inline';
  img-src 'self' data: https://*.tile.openstreetmap.org; connect-src 'self' https://<api-origin>;
  frame-ancestors 'none'; base-uri 'none'; form-action 'self'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY            (for older browsers)
Referrer-Policy: strict-origin-when-cross-origin   (no-referrer on /i/*)
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

TanStack Start's inline bootstrap scripts need a nonce or hash; if that is too invasive for now, ship `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy` and HSTS first — they are free wins.

---

## Medium

### 3. Public API reference, full OpenAPI spec, third-party script on the API origin

**Evidence**

```
GET /api-reference            → 200 text/html   (Scalar UI)
GET /api-reference/spec.json  → 200 application/json
```

The page loads its renderer from `https://cdn.jsdelivr.net/npm/@scalar/api-reference` with no `integrity` attribute and no CSP.

**Impact.** Anyone can enumerate every procedure, its input schema and error codes without signing in. More importantly, a compromised or hijacked CDN package executes JavaScript **on the API origin** — the same origin that holds the `SameSite=None`, `Secure`, `HttpOnly` session cookie — and can call `/api/auth/*` and `/rpc/*` with credentials. The origin check (`Origin` header) is satisfied because the script runs on that origin.

**Fix.** Remove `OpenAPIReferencePlugin` from the production handler (keep it behind an env flag for local dev), or gate `/api-reference*` behind a signed-in check. If it must stay public, self-host Scalar and add SRI + a strict CSP.

### 4. Unbounded PDF rendering

**Evidence** — `apps/server/src/print-pdf.ts`: auth is required, but there is no rate limit and `MAX_SHEETS = 300`; every call starts a Browser Rendering session with `cacheTTL: 0`.

**Impact.** Any signed-in host — or a stolen session — can loop requests and burn the Browser Rendering quota/cost, degrading PDF export for real hosts. The endpoint also renders arbitrary host-supplied card content, which is expected, but the volume is not bounded.

**Fix.** Reuse `allowRequest(db, \`pdf:${userId}\`, …)` (e.g. 5 per 10 min per user), lower the sheet cap, and keep `cacheTTL` for identical jobs.

### 5. Public repo, unprotected branch, push-to-deploy

**Evidence**

```
$ gh repo view Tenuka22/invite-me --json visibility,isPrivate → PUBLIC, isPrivate: false
$ gh api repos/Tenuka22/invite-me/branches/master/protection → 404 "Branch not protected"
```

`.github/workflows/deploy.yml` runs `bun alchemy deploy --stage prod --yes` on every push to `master`, with `CLOUDFLARE_API_TOKEN`, `BETTER_AUTH_SECRET`, `INVITE_LINK_KEY` and the OAuth client secrets in the `production` environment. Actions are allowed from any source (`allowed_actions: all`, `sha_pinning_required: false`).

**Impact.** Any account with write access — or anyone who compromises one — can ship code to production with no review, and an accidental push goes live immediately. The deploy token is long-lived and its scope is unknown (account-wide tokens are the default when creating one).

**Fix.** Protect `master` (PR + review + status checks), add required reviewers to the `production` environment, create a Cloudflare token scoped to *Workers Scripts: Edit* + *D1: Edit* for this account only, and rotate it. Consider deploying from tags instead of every push.

### 6. Auth rate limiting is per-isolate

**Evidence** — `requireWebOrigin` and better-auth are the only gates on `/api/auth/*`. Better Auth's default limiter stores counters in memory, and each Worker isolate has its own memory; the app's own D1 limiter (`allowRequest`) is used only by `invite.resolve` and `invite.rsvp`.

**Impact.** Credential stuffing / session-endpoint hammering is spread across isolates, so the effective limit is `isolate-count × limit`. Sign-in is OAuth-only (good: no password database), but `/api/auth/*` still does DB work per request.

**Fix.** Put `allowRequest` in front of `/api/auth/*`, or add a Cloudflare rate-limiting rule on the API hostname, and consider Turnstile for the sign-in page.

### 7. `mapsUrl` is rendered as a link without scheme validation

**Evidence** — `cardSchema.mapsUrl: z.string().max(500)`; `mapsLinkFor()` returns it unchanged; `stage.tsx` renders `href={mapsLinkFor(card)}`.

**Impact.** React 19 neutralises `javascript:` URLs, so this is not XSS. But `data:`, `file:` and arbitrary `https:` links pass through as a clickable "Open in Google Maps" button, which is a phishing/redirect vector from a host-editable field (e.g. a collaborator editing the card).

**Fix.** Reuse `isGoogleMapsUrl()` server-side in the invitation save path and drop/blank anything that is not an `https` Google Maps link.

---

## Low

### 8. `recordOpen` has no throttle

`guestResolver.resolve` and `rsvp` call `throttle()`; `recordOpen` does not, and `openGuest` always performs an UPDATE. A guest (or anyone holding a link) can inflate `opens`/`lastOpenedAt` and generate write load. Add the same per-IP window, and optionally dedupe to one open per party per few minutes.

### 9. Invitation secret in the URL path

The link is `/i/<clientId>/<partyId>.<secret>`; the secret is the capability. Modern browsers default to `strict-origin-when-cross-origin`, so the map tiles and the Google Maps link (already `rel="noopener noreferrer"`) do not receive the path — but in-app webviews and older browsers can. Send `Referrer-Policy: no-referrer` on `/i/*` and keep the existing `noindex, nofollow`. (The guest page already sets `noindex, nofollow` — good.)

### 10. No `Cache-Control` on RPC responses

`POST` responses are not cached by browsers or Cloudflare, but guest payloads contain names, seats, notes and RSVP state. Add `Cache-Control: no-store` to `/rpc/*` responses. Auth endpoints already send `no-store` — good.

### 11. Dependency advisory

`bun audit`: `minimatch@10.2.5` — moderate DoS (GHSA-g3hv-75wg-m249) through `nx` and `shadcn > ts-morph`. Build-time only; not in the Worker bundle. `bun audit fix` clears it within range.

### 12. CI hardening gaps

No dependency audit step, no Dependabot (API returns "Dependabot alerts are disabled"), Actions pinned to tags (`actions/checkout@v4`) rather than commit SHAs, `allowed_actions: all`. Secret scanning is enabled with 0 open alerts — good.

### 13. No edge WAF/bot protection observed

`?q=1' OR '1'='1` and `?q=<script>alert(1)</script>` returned `200` (the app page), not a Cloudflare block; path traversal returned the app's own `400`. Expected on a bare `workers.dev` hostname, but it means all abuse protection is application-level. A custom domain with managed rules + rate-limiting rules is the cheapest upgrade.

### Info

- The web Worker answers **every** method (`POST /` → `200` SSR HTML) instead of returning 405. Harmless, but noisy.
- `GET /rpc/healthCheck` → `405`; RPC is POST-only. Correct.
- `/api-reference/openapi.json` → 404 while `/api-reference/spec.json` → 200; only the latter needs locking down.

---

## What is already done well

- **CORS is pinned** to the single web origin (`Vary: Origin`, no `Access-Control-Allow-Origin` for `https://evil.example`), with `credentials: true` only for that origin.
- **CSRF gate**: every non-GET `/rpc/*` and `/api/*` request without `Origin: <CORS_ORIGIN>` is rejected — verified `403 {"message":"Cross-site request blocked"}` for foreign-origin and no-Origin POSTs. This is what makes `SameSite=None` acceptable here.
- **OAuth redirect validation**: `POST /api/auth/sign-in/social` with `callbackURL: https://evil.example` → `403 INVALID_CALLBACK_URL`.
- **Guest authorization**: HMAC-SHA256 secret derived server-side, constant-time comparison, and one uniform `{"state":"closed"}` for unknown party, wrong secret and revoked links — no enumeration oracle. Party ids and secrets are 128-bit random / 256-bit derived.
- **No IDOR found**: every host query is scoped by `clientId` derived from `userId` (`ensureClient`), including deletes and revokes; guests only ever reach their own party through the capability secret.
- **No SQL injection surface**: Drizzle parameterises everything; the rate-limit upsert uses bound values.
- **No XSS sinks**: no `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `new Function`; React escapes all card and party text.
- **Cookie flags** are correct for the cross-site setup: `HttpOnly`, `Secure`, `SameSite=None`; 30-day session with a 5-minute signed cookie cache.
- **Secrets hygiene**: `.env` files are untracked (`.gitignore`), no env file was ever committed, targeted history scans for `sk_live`/`gho_` found nothing, GitHub secret scanning reports 0 alerts, and the PR/check job has no access to secrets.
- **Local machine**: Windows 11 Home, Defender real-time on, firewall on for Domain/Private/Public, the only app listener is the dev server on `127.0.0.1:3001`, and no app port is bound to the LAN. (`445`/`135`/`7680` are standard Windows services.)
- Guest route sets `noindex, nofollow`; the print job travels in the URL fragment so it never reaches server logs.

---

## Unverified (needs a Cloudflare API token / dashboard)

The account-level half of a Cloudflare security audit could not be run from here because no token is present locally and deploys authenticate inside GitHub Actions:

1. **WAF / managed rules / Bot Fight Mode** on the zone (none observed from outside on `workers.dev`).
2. **TLS minimum version and cipher policy** on a custom domain. (TLS 1.3 with `TLS_AES_256_GCM_SHA384` verified; a TLS 1.0/1.1 probe returned no handshake output — inconclusive, not proof they are disabled.)
3. **Always Use HTTPS / HSTS zone settings** (a custom domain is needed for these).
4. **Cloudflare Access** on any admin surface (none is deployed today).
5. **API token scope** of `CLOUDFLARE_API_TOKEN` and its rotation age.
6. **D1 Time Travel / backup retention**, and whether R2 (if enabled later) has lifecycle rules.
7. **Workers Logs retention** and who can read them (request paths include invitation secrets for `/i/*`).
8. **Account members / 2FA enforcement** on the Cloudflare and GitHub accounts.

Also not exercised: an authenticated end-to-end run (sign in → create invitation → add guest → RSVP → PDF), because there is no test account on this machine; and no fuzzing/DAST beyond the probes listed above.

## Suggested fix order

1. Custom domain + Always Use HTTPS + HSTS + `frame-ancestors 'none'` + `nosniff` (fixes #1 and the clickjacking half of #2).
2. Remove the public OpenAPI reference from production (#3).
3. Rate-limit `/api/print-pdf` and `/api/auth/*` (#4, #6).
4. Protect `master` and scope/rotate the Cloudflare token (#5).
5. Validate `mapsUrl` as a Google Maps HTTPS link (#7).
6. Add `no-store` to RPC responses, throttle `recordOpen`, and send `Referrer-Policy: no-referrer` on `/i/*` (#8–#10).
