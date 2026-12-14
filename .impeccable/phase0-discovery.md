# Phase 0 — Discovery (read-only)

Date 2026-12-14. Evidence: current working tree (uncommitted "Sandakada v2" work included), screenshots in `.impeccable/screens/p0/` taken with `tools/shot.mjs` (headless Chrome) against `vite dev` on :3011 + a seeded mock API on :3010 (one signed-in host, 2 invitations, 6 guest parties). The real local stack (`bun run dev`, :4001/:4000) runs too, but no sign-in provider is configured locally, so host screens need the mock. Source not edited.

## Skills

| Skill | Status |
|---|---|
| impeccable | Installed. Its launcher failed on Windows (`could not make the verified download executable`), so `impeccable context/detect/shot` did not run; I read PRODUCT.md/DESIGN.md directly. |
| design-taste-frontend, frontend-design | Installed (used from Phase 1). |
| zero-slop / no-slop, avoid-ai-design, minimalist-ui | **Not installed.** The baseline below is a manual rubric, not `no-slop --autopsy` output. |

## (a) Screens and flows

| Route | Who | Purpose | Notes |
|---|---|---|---|
| `/` | visitor / host | Landing (signed out) · Home (signed in: resume card, upcoming, New) | Home and Invitations overlap |
| `/login?next` | visitor | Google / GitHub sign-in, shows chosen design on md+ | Only social providers |
| `/invitations` | host | List of invitations (thumb, status, replies, Manage, ⋯) | |
| `/invitations/new?preset` | host | Pick one of 4 presets → `invitations.create` | |
| `/invitations/$id` | host | Manage: meter, guest search + filter chips, guest rows (Copy link, Share, ⋯), preview, Print | Primary workspace |
| `/invitations/$id/edit` | host | Sectioned editor (Names, Date & time, Venue, Hosts, Wording, Schedule, Greetings, Design & look, Rules) with autosave + live preview | Preview is a 40 px thumb on phones |
| `/invitations/$id/print` | host | Print / PDF (server renders `/print-sheet`) | |
| `/profile` | host | Name, email, sign out | |
| `/i/$clientId/$token` | guest, no account | The invitation: preset art, RSVP sheet (yes/maybe/no + headcount), info sheet (when/where, map, .ics, contacts), first-visit tour | Closed state for bad/revoked links |
| `/preview/$preset`, `/print-sheet`, `/prototype/$preset`, `/design` | internal | Iframe preview renderer, print renderer, dev controls, old showcase | |

```mermaid
flowchart LR
  V[Visitor /] -->|Use this design| L[/login/] --> N[New] --> E[Edit card] --> M[Manage]
  M -->|Add guest dialog| M
  M -->|Copy link / Share| W((WhatsApp)) --> G[/i/client/token/]
  G --> R[RSVP sheet] --> G
  G --> I[Info sheet: map · calendar · call]
  M --> P[Print / PDF]
  G -.revoked/bad.-> C[Closed]
```

## (b) Users (from code)

- **Host / owner**: Better Auth user (Google or GitHub); one `client` row per user; owns events and parties.
- **Co-host (bride/groom)**: `event_admin` table (owner/admin roles) exists in the schema; **no router uses it**. Not a working role.
- **Guest party**: no account. HMAC link `/i/<client>/<party>.<secret>`; sees only its own name, seats, seat label, host note; answers yes / maybe / no with headcount; rate-limited.
- No platform-admin role.

## (c) Top 10 problems

1. **Desktop is a website, not an app.** Top nav + centred 1104 px column; no sidebar, breadcrumbs or command palette; the list leaves half the screen empty (`list-1440.png`).
2. **Tokens live in the wrong layer.** `packages/ui/src/styles/globals.css` is stock shadcn neutral + DM Sans; the real palette sits in `apps/web/src/styles/tokens.css` scoped to `.host-app`, so anything outside it falls back to grey/DM Sans.
3. **Two primitive libraries.** `apps/web/src/components/ui/*` (Base UI) vs `packages/ui/src/components/motion/*` (Button, Tabs, Select, Input, Radio, BottomSheet, CenterMorphModal…); most of the motion set is unused, Button/Tabs exist twice.
4. **Mobile is a website with a tab bar.** 3 tabs (Home ≈ Invitations), "+" sits top-right out of thumb reach, "Add guest" scrolls away; a 270 px meter sits before the first guest (`manage-390.png`).
5. **Guest rows are noisy.** Copy link (outlined) + Share + ⋯ repeated on every row; filter chips clip mid-word ("Not op") at 834 and 1440 with no affordance; search's only label is the placeholder "e.g. Nimal".
6. **Editing on a phone has no feedback.** Preview shrinks to a 40 px thumb + "Enlarge" (`edit-390.png`); on desktop the sticky Done bar cuts off the bottom of the preview (`edit-1440.png`).
7. **Live-iframe thumbnails.** One iframe per tile: blank cream box at 3.5 s on `home-1440.png`; the Amaya & Nuwan tile briefly shows sample names "BINURI SAMEERA" (`list-390.png`). Costly on slow phones.
8. **Guest page legibility.** The first-visit chip "Change your answer anytime" sits right on top of the "Invited · seats" line; the 13 Dec audit measured 8.9–12.5 px text on the cards at 390 px, for an audience that includes elders; decorative blurred radial blobs behind the card.
9. **The meter mixes units.** Headline counts seats, the bar counts invitations ("Invitations by reply, not seats"); 6 colours + 6-row legend + a "What do these mean?" popover. Red "Declined" and pink-outline "Awaiting" are close in hue.
10. **Access gaps.** Sign-in is Google/GitHub only (an email-OTP sender exists in `packages/auth/src/email.ts` but isn't wired); creating requires an account although PRODUCT.md says "with or without an account"; co-hosts are not implemented; `locale` is hard-coded `"en"`; Noto Sinhala/Tamil are named in the font stack but not installed; `<html class="light">` is hard-coded (no dark mode).

## (d) Slop baseline — manual rubric (13 items from the brief)

| Item | Result | Evidence |
|---|---|---|
| Purple/violet gradients | clean | none in host UI |
| Glassmorphism by default | clean | — |
| Inter as lazy default | **fail** | host body = Inter Variable |
| Identical feature cards | partial | landing: 4 equal tiles, 4 equal primaries (12-13 audit) |
| Emoji as icons | clean | grep 0 |
| Empower/Seamless/Elevate copy | clean | grep 0 |
| Gratuitous blur/glow | partial | radial blobs on the guest stage |
| Random shadows | clean-ish | 13× `shadow-overlay`, 2 one-off shadows |
| Inconsistent radii | partial | sm/md/lg/xl/pill/full + `rounded-[2.25rem]` |
| Centred everything | clean | — |
| Lorem / placeholder | partial | default card "MR. XXX & MRS. XXXX" |
| Fake testimonials | clean | — |
| Unmodified shadcn | **fail** | packages/ui globals are stock shadcn |

Score: 7 clean, 4 partial, 2 fail → **9 / 13 (≈ 69 / 100)**. Most slop sits in the system layer, not on the screens.
