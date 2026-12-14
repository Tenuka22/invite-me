# Discovery audit (phase one, read-only)

Date: 2026-12-13. Repo: `C:/Users/tenuk/Projects/invite-me`. Windows. No source files edited. Marked `[INFERENCE]` where not observed.
Screenshots: `.impeccable/screens/before/` (79 PNGs, naming below). Scratch tooling (mock API, CDP script) lives in `%TEMP%\invite-mock\`, outside the repo.

---

## 1. Check scripts and baseline

Stack facts: Bun 1.4.5 workspaces (`apps/web`, `apps/server`, `packages/{api,auth,config,db,infra,ui}`), Nx 24 only wraps `check-types` / `build` / `dev`. Typecheck, build and unit tests of the API package are the only automated checks. `.oxlintrc.json` = correctness errors only; `.oxfmtrc.json` empty.

| Check | Exact command (run from repo root) | Baseline 2026-12-13 |
|---|---|---|
| Format check | `bun x oxfmt --check` (`bunx` is not on PATH here; do NOT run `bun run check`, it is `oxlint && oxfmt --write` and rewrites files) | **FAIL**: "Format issues found in above 170 files" of 234 (including untouched ones: `.github/workflows/deploy.yml`, `CHANGELOG.md`, `DESIGN.md`, most of `packages/ui/**`, `tools/*.mjs`, `tmp-illus/*.html`). Files are CRLF (`git config core.autocrlf=true`, `file router.tsx` says CRLF). [INFERENCE] oxfmt wants LF, so this is pre-existing noise. Never use it as a regression signal; compare per-file only if you format yourself. |
| Lint | `bun x oxlint` | **FAIL, 3 pre-existing errors**: `apps/server/src/env.server.ts:2:1 typescript(triple-slash-reference)`; `apps/web/src/presets/tour.tsx:56:56 eslint(no-unused-expressions)`; `packages/db/src/schema/index.ts:3:1 typescript(no-useless-empty-export)`. Any new line beyond these three is a regression. |
| Typecheck | `bun run check-types` (= `nx run-many -t check-types`; web = `tsc -b ../../packages/api && vite build && tsc --noEmit`) | **PASS**, 7/7 tasks, 1m 1s (web 49.8 s, so it includes a full vite build) |
| Unit tests | `bun test packages/api` (this is what CI runs; 4 files: card, maps, party, rate-limit) | **PASS** 28 tests, 265 expects, 1.5 s |
| Browser tests | **None exist.** No Playwright/Vitest/Cypress config, no test files under `apps/web`. `jsdom` and `@testing-library/*` are web devDeps but unused. | n/a |
| Build | `bun run build` (= `nx run-many -t build`; web = `tsc -b ../../packages/api && vite build`) | **PASS** 5/5 tasks, 14 s |
| CI (`.github/workflows/deploy.yml`) | `bun install --frozen-lockfile`, `bun run check-types`, `bun test packages/api`; deploy on master via `alchemy deploy --stage prod` | n/a |

Cheapest per-change loop: `cd apps/web && bun x tsc --noEmit` (after `tsc -b ../../packages/api` has been run once) plus `bun x oxlint`.

### Dev server
- Web: `cd apps/web && bun x vite dev` (root `bun run dev:web` = nx wrapper of `vite dev`). `vite.config.ts` pins **port 3001** (`http://localhost:3001`). `HANDOVER.md` mentions 4001/4000; that file is stale (references `/home/tenu22`, old file names).
- API: `apps/web/.env` has `VITE_SERVER_URL=http://localhost:3000`. The real server (`apps/server`, Hono + oRPC + Better Auth + D1) is started via Alchemy and needs a Cloudflare token, so it is not available offline. The login is Google/GitHub only.
- **State when I arrived: nothing listened on 3000/3001/4001/4173.** The user's Chrome (CDP relay) has exactly one tab, a Figma file ("Shoot & Grow: Product Redesign"), no tab for this app. So "the app open in Chrome" is not a local dev URL I can adopt.
- I started two supervised services for the audit and left them running: `webdev` (vite on 3001) and `mockapi2` (Bun mock of `/api/methods`, `/api/auth/get-session`, `/rpc/*` on 3000, currently **signed-out** mode; started with `NOAUTH=1`). Stop with `o2ctl services stop webdev` / `mockapi2`. The mock source is `%TEMP%\invite-mock\mock.ts` (signed-in mode = run without `NOAUTH`; the guest-page preset is switched by a party id starting with `bd`, e.g. `/i/c1/bd1.S`, once per mock process).
- Playwright/Puppeteer are not installed. `tools/shot.mjs` (CDP against `C:\Program Files\Google\Chrome`, port 9333) exists and is untracked; my own script `%TEMP%\invite-mock\audit.mjs` (CDP, port 9444, own profile) takes the screenshots and metrics. omp's built-in WebKit browser tab hung ("page unresponsive") on this app, so Chrome CDP was used.

---

## 2. Route inventory (`apps/web/src/routes`)

Router: TanStack Start file routes. Root `__root.tsx` sets `<html lang="en" class="light">`, title "InviteMe", imports `@fontsource-variable/dm-sans`, mounts `<Toaster/>`, dev-only devtools behind `?devtools`. Query client: `staleTime 60s`, global query error toast. oRPC client in `utils/orpc.ts` (`credentials: include`, `${VITE_SERVER_URL}/rpc`).

| URL | File | Auth | SSR | Loader / data (oRPC) | Main components | Key interactions |
|---|---|---|---|---|---|---|
| `/` | `index.tsx` | public (session-aware) | `ssr:false` | `beforeLoad`: Better Auth `getSession` (try/catch, falls back to visitor). Signed in: `invitations.list` (via `ResumeInvitation`) + per-card `parties.list` (via `useSummary`). | `HostShell`, `HomeHero` + `DesignFan` (3 presets), `ResumeInvitation`, 4 design tiles (motion `Card`, `InvitationCard`) | Signed out: "Pick a design" anchor, per-design "Use this design" links to `/login?next=/invitations/new?preset=<id>`. Signed in: "Use this design" runs `invitations.create` then navigates to edit. |
| `/login` | `login.tsx` | public; redirects if signed in | `ssr:false` | `beforeLoad` session check; client `fetch(/api/methods)` for provider availability; `validateSearch {next?}` (only same-origin paths) | `BrandMark`, `InvitationCard` (sample of the chosen design, md+ only), `Button`, `EmptyState`, `LoginSkeleton` | `authClient.signIn.social` Google / GitHub, `callbackURL = origin + next`; error toast; "Try again" |
| `/invitations` | `_auth/invitations/index.tsx` | session (`_auth` guard) | `ssr:false` | `invitations.list`; per tile `parties.list` (summary) | `InvitationList` -> `InvitationTile` (`InvitationCard`, `StatusBadge`, Menu), empty state `FirstInvitation` + `TemplatePicker` | Open, "Configuration" button, tile menu: Print or PDF (route `/invitations/$id/print`), Duplicate (create+save), Delete (AlertDialog) |
| `/invitations/new` | `_auth/invitations/new.tsx` | session | `ssr:false` | `validateSearch {preset?}`; mutation `invitations.create` | `PageHeader`, `BackLink`, `TemplatePicker`, `FlowBar` | Pick one of 4 designs, "Use this design" -> create -> edit |
| `/invitations/$id` | `_auth/invitations/$id/index.tsx` | session | `ssr:false` | `invitations.get`; `parties.list` polled every 10 s (guest list + meter); mutations `parties.revoke`, `parties.markShared`, `invitations.remove/create/save` | `PageHeader` with Add guest / Edit card / More menu, `InvitationCard` thumbnail (opens preview Dialog), `HostMeter`, `GuestList` (search, `FilterChips`, `GuestRow`), `AddGuestDialog`, `PrintDialog`, `AlertDialog` | Add guest; copy / native share / WhatsApp link; "Show link" dialog; print per guest; revoke; duplicate; delete; filter and search |
| `/invitations/$id/edit` | `_auth/invitations/$id/edit.tsx` | session | `ssr:false` | `invitations.get`; autosave (800 ms debounce, Zod `cardSchema`, flush on unmount) via `invitations.save`; `invitations.resolveMaps` from `MapsLinkField` | `TextField`, motion `DatePicker`, `MapsLinkField`, `CustomizeList` (Hosts, Wording, Event schedule, Guest greetings, Design, Look dialogs), live `InvitationCard mode=print` (sticky from `lg`), `FlowBar` (Saved/Saving/Invalid/Failed indicator, Preview dialog below `lg`, Done) | Edit essentials inline; customise rows open dialogs; preview is a modal on phones |
| `/invitations/$id/print` | `_auth/invitations/$id/print.tsx` | session | `ssr:false` | `validateSearch {guest?}`; `invitations.get`, `parties.list` inside the dialog | `BackLink` + always-open `PrintDialog` (whose card, size A6/A5/A4, orientation, bleed/crop switch, `SheetPreview`) | Print (browser) or Download PDF (POST `/api/print-pdf`, headless render of `/print-sheet`); closing navigates back |
| `/profile` | `_auth/profile.tsx` | session | `ssr:false` | session from route context | `PageHeader`, name/email `dl`, Sign out button | `authClient.signOut` |
| `/i/$clientId/$token` | `i/$clientId/$token.tsx` | **public**, capability link `<partyId>.<secret>` | SSR on, but loader skips the request on server | `invite.resolve` (prefetch in loader, staleTime 5 min), `invite.recordOpen` once per view (ref guard), `invite.rsvp` | `GuestSkeleton`, preset `GuestPage` (via `presetFor`), `Closed` fallback | Reply (yes + headCount / maybe / no), toast; everything else lives in the preset stage |
| `/preview/$preset` | `preview.$preset.tsx` | public, `noindex` | SSR on | none; `validateSearch {lite?, print?}`; 404 for unknown preset | the preset `GuestPage` with sample or posted content | Used inside `InvitationCard` iframes. Listens for `postMessage {type:"invite-preview", card, party}` (same-origin only) and answers `invite-preview-ready`. Without `lite`/`print` it is the full guest page including first-visit tour. |
| `/print-sheet` | `print-sheet.tsx` | public, `noindex`; payload in URL fragment | `ssr:false` | decodes `#<base64url json>` = `PrintPayload {size, landscape, marks, card, parties[]}` | `PrintStyle`, `Sheet` per party | Sets `body[data-ready]` 1.2 s after every card reported ready; the server PDF job waits for it |
| `/design` | `design.tsx` | public, `noindex`, not linked | `ssr:false` | none | every `components/ui` primitive in every state | showcase only |
| `/prototype/$preset` | `prototype/$preset.tsx` | DEV ONLY (`import.meta.env.DEV` else 404) | SSR on | none | preset `GuestPage` + floating "Prototype controls" (`LookPicker`, age group buttons) using packages/ui `Button` | design scratchpad |
| (layout) `_auth` | `_auth/route.tsx` | guard `getSession()` -> redirect `/login` | `ssr:false` | `beforeLoad` session | `HostShell` + `PageSkeleton` pending | |
| 404 | `components/not-found.tsx` via router default | | | | `NotFound` ("This page doesn't exist" dashed card, Go home) | |

Shell (`components/host-shell.tsx`): fixed top bar (brand, nav links from md, "+ New invitation" button; "Sign in" when signed out); bottom pill tab bar below md (Home, Invitations, Profile) for signed-in users; `FlowBar` (portal into a fixed bottom action bar) replaces the tab bar on edit / new / add-guest flows. Publishes `--header-h` and `--bottom-bar-h`. Root font scales to 106.25 % at 48rem and 112.5 % at 90rem via `html:has(#main)`.

---

## 3. Component inventory

### 3a. `apps/web/src/components/ui/` (host primitives, Base UI wrappers, 744 lines total; barrel `index.ts`)
| File | Exports | Variants / notes |
|---|---|---|
| `button.tsx` | `Button`, `buttonStyles()`, types | variants primary / secondary / ghost / danger; sizes md (44 px) / lg (48) / icon (44); `loading`, `icon` |
| `badge.tsx` | `Badge` | tones neutral / success / warning / danger / info, always icon + label |
| `field.tsx` | `Field`, `Input`, `Textarea`, `Fieldset`, `CONTROL` | label, description, error, `optional` |
| `dialog.tsx` | `Dialog`, `DialogTrigger`, `DialogClose`, `DialogContent` (sizes sm/lg/xl, `hideTitle`, `footer`), `AlertDialog*` | sheet below md, centred from md |
| `menu.tsx` | `Menu`, `MenuTrigger`, `MenuContent`, `MenuItem` (danger), `MenuSeparator` | |
| `popover.tsx` | `Popover*`, `TooltipProvider`, `Tooltip` | |
| `select.tsx`, `radio-group.tsx`, `toggle-group.tsx` (`SegmentedControl`, `FilterChips`), `switch.tsx` (`Switch`, `Checkbox`), `number-field.tsx`, `tabs.tsx` (`Tabs`, `TabsList`, `Tab`, `TabsPanel`), `collapsible.tsx` (`Collapsible`, `Accordion`, `AccordionItem`), `progress.tsx` (`Progress`, `Avatar`), `skeleton.tsx`, `empty-state.tsx`, `page-header.tsx` (`PageHeader`, `BackLink`) | | |

### 3b. `apps/web/src/components/` (feature components)
`host-shell` (HostShell, FlowBar, useNewInvitation), `brand` (BrandMark, Brand: a diamond-in-diamond mark + "Invite Me" wordmark), `invitation-card` (THE card renderer: iframe of `/preview/<preset>?lite=1|print=1`, 390 px reference width, scaled with CSS transform, lazy-mounted via IntersectionObserver, postMessage handshake; also `invitationTitle`, `invitationDate`, `CARD_ASPECT = 9/16`), `invitation-tile` (InvitationTile, InvitationList, FirstInvitation, `useCreateInvitation`, `useSummary`, `StatusBadge`, `venueLine`), `home-sections` (HomeHero, DesignFan, ResumeInvitation), `new-invitation-dialog` (`TemplatePicker` radiogroup of 4 live cards, `NewInvitationDialog`), `guest-manager` (GuestList), `guest-row`, `guest-status` (7 statuses: confirmed / maybe / declined / awaiting / not-opened / not-shared / revoked, `StatusHelp` popover), `guest-share.ts` (link building, WhatsApp URL, native share, `markShared` mutation), `host-meter` (POLL_MS 10 s, headline + Progress), `add-guest-dialog`, `age-figure` (`AgeAvatar` using `/public/age/*.svg`), `card-fields` (TextField, HostFields, WordingFields, MapsLinkField, ListEditor), `customize-dialogs` (CustomizeList), `print-dialog` / `print-sheet` (SIZES a6/a5/a4, PrintPayload, layoutFor, Sheet, SheetPreview, PrintStyle), `skeletons`, `toaster` (Base UI toast wrapper with `toast.success/error/info`, Undo action), `not-found`, `route-error`.
Also `lib/guess-gender.ts` (name -> figure guess), `lib/auth-client.ts` (Better Auth React client, 60 s cached `getSession`), `functions/get-user.ts`, `middleware/auth.ts`.

### 3c. `packages/ui/src` (`@invite-me/ui`, shadcn "base-lyra" style + a library of Motion components)
Exports map: `./globals.css`, `./lib/*`, `./components/*` (all under `components/motion/`), `./hooks/*` (empty). Deps: motion, Base UI, cva, tailwind-merge, tw-animate-css, `shadcn`, `@shadcn/react`, lucide.
`components/motion/`: `button/base` (Button, ButtonLink; variants incl. primary / secondary / outline / ghost, sizes), `button/stateful` (StatefulButton idle/loading/success), `card` (Card with size/variant, CardHeader/Title/Description/Action/Content/Footer), `tabs` (pill variant, shared-layout), `bottom-sheet` (snap points, drag), `animated-badge`, `animated-number`, `date-picker`, `date-range-picker` (+ `date-range-picker/*`, 1006 lines), `adaptive-stepper`, `alert`, `animated-sidebar` (1192 lines), `animated-toast-stack`, `center-morph-modal`, `dock`, `input`, `liquid`, `loader`, `magnetic`, `popover-morph`, `radio`, `select`, `shared-layout-bg`, `not-found/*`. Utilities: `lib/ease.ts`, `lib/focusable.ts`, `lib/presence-gate.tsx`, `lib/touch.ts`, `lib/i18n.tsx`, `lib/utils.ts` (`cn`), `lib/hooks/*` (use-focus-trap, use-hover-capable, use-listbox, use-on-open, use-row-cursor).

**Where the packages/ui motion components are actually imported from apps/web** (everything else in packages/ui is unreferenced by the app):
- `motion/button/base` (Button, ButtonLink): `presets/stage.tsx`, `presets/tour.tsx`, `presets/beira-dusk/art.tsx`, `routes/prototype/$preset.tsx`
- `motion/button/stateful`, `motion/animated-badge`, `motion/animated-number`, `motion/bottom-sheet`, `motion/tabs`: `presets/stage.tsx` (guest RSVP sheet, info sheet, days-to-go counter)
- `motion/card`: `routes/index.tsx`, `components/invitation-tile.tsx`
- `motion/date-picker`: `routes/_auth/invitations/$id/edit.tsx`
- `@invite-me/ui/lib/utils` (`cn`): 21 files
- `@invite-me/ui/globals.css`: via `apps/web/src/index.css`

**Duplicates / overlaps**: Button (ui/button vs motion/button/base), Tabs (ui/tabs host vs motion/tabs guest sheet), Card (only motion/card used on home + tiles, no host `Card` primitive), Toast (components/toaster on Base UI vs unused `animated-toast-stack`), Dialog/sheet (ui/dialog vs motion/bottom-sheet + center-morph-modal), Input/Select/Radio (ui/* host vs motion/* unused), Skeleton. The date picker popup is the motion one and is not on the host tokens in places (see audit below).
`packages/ui/src/styles/globals.css` is the shadcn neutral grey/DM Sans token set (`:root` and `.dark`, `--font-sans: DM Sans`). The host tokens only apply under `.host-app`. Anything outside `.host-app` (guest `Closed` state, `/prototype` controls, preset sheets without a tone class) inherits those neutrals and DM Sans.

---

## 4. Preset architecture (`apps/web/src/presets`)

Contract (`types.ts`):
```ts
RsvpAnswer = "yes" | "maybe" | "no"
GuestPartyView = { displayName; ageGroup: AgeGroup|null; seats: number; seatLabel: string|null; rules: string|null }
GuestPageProps = { card: Card; party: GuestPartyView; answer: string /* pending|yes|maybe|no */;
  pending?: RsvpAnswer; onAnswer(status, headCount); lite?: boolean; print?: boolean }
Preset = { name; blurb; lookOptions: readonly LookOption[]; GuestPage: ComponentType<GuestPageProps> }
```
`index.ts`: `PRESETS: Record<PresetId, Preset>` and `presetFor(id)` (falls back to golden). `look.ts`: `LookChoice`, `LookOption {key,label,hint?,choices,default}`, `Look`, `resolveLook(options, raw)` (fills defaults, drops unknown values). Preset ids (the API enum, `packages/api/src/invites/card.ts`): `traditional-golden-caller`, `beira-dusk`, `ceylon-block-print`, `sanni-tiles`.

| Preset | Name / blurb | Look options (stored in `card.look`) | Fonts | What it renders | Files |
|---|---|---|---|---|---|
| traditional-golden-caller | "Ivory paper and a gold mandala, on one screen." | `backdrop`: ivory (default) / rose / midnight / emerald | Cormorant Garamond 400/500 | Gold double border, mandala (SVG + CSS), centred names, date block, "Invited" line | `art.tsx`, `art.css` (389 L), `mandala.tsx`, `mandala.css`, `config.ts` |
| beira-dusk | "A sunset over Beira Lake, on one screen." | `hour`: dusk (default) / golden; `music`: offer (default) / off | Gloock 400, Hanken Grotesk 400/600 | Gradient sky, flat Seema Malaka pavilion + palms silhouette (`scene.tsx` `Horizon`), floating circles, sun; **music**: `music.ts` `startMusic()` builds drone + pentatonic bells with WebAudio (no audio files), starts only from a button in the stage `corner` slot, `stop()` fades out | `art.tsx`, `scene.tsx`, `beira.css`, `music.ts`, `config.ts` |
| ceylon-block-print | "Hand-drawn island motifs in red ink or coral and sage, left aligned." | `palette`: crimson (default) / coral | Hanken Grotesk 400/600, Fraunces Variable (names) | Oatmeal paper in dark frame, left-aligned big names with ampersand, red rules, corner quarter-circles, bottom row of motifs (`motifs.tsx`: Corner, Diamond, Frangipani, Leaves, Lotus, Ring) | `art.tsx`, `motifs.tsx`, `ceylon.css`, `config.ts` |
| sanni-tiles | "Heavy capitals over a grid of flat-colour tiles, left aligned." | `palette`: teal (default) / clay | Hanken Grotesk 400/600/800 | Heavy caps names, 3x4 grid of flat-colour glyph tiles (`glyphs.tsx` `Glyph`), big date numerals | `art.tsx`, `glyphs.tsx`, `tiles.css`, `config.ts` |

Shared frame:
- `stage.tsx` `GuestStage` (+ `StageProps` = `GuestPageProps & {toneClass, children, infoExtra?, corner?}`): wraps a preset's artwork in `.stage .stage-art[data-tour=card]`, a floating bar with CTA `.stage-cta[data-tour=rsvp]` ("Will you attend?" -> label follows `answer`) and `.stage-more[data-tour=more]` (info button), a **BottomSheet RSVP** (headcount stepper when `seats>1`, three `StatefulButton` answers "Yes, we'll come / Not sure yet / Can't make it"), a **BottomSheet info** (days-to-go `AnimatedNumber`, reply `AnimatedBadge`, tabs Details [when, where + Leaflet `VenueMap`, "Open in Google Maps", "Add to calendar", seat label, `card.rules`, `party.rules`] / Schedule [sub-events + start + end] / Contact [`tel:` buttons per RSVP contact, Share, `infoExtra`, "Show me around again"]), and the first-visit `Tour`. `lite` removes the bar, map, music and tour so thumbnails paint fast. `stage.css` (≈460 L) defines `.stage-*` classes and `--st-*` tone variables per `tone-golden-{ivory,rose,midnight,emerald}`, `tone-beira`, `tone-ceylon-{crimson,coral}`, `tone-sanni-{teal,clay}`; one breakpoint at `max-width:34rem` and `prefers-reduced-motion`.
- `tour.tsx`: `useFirstVisit(enabled)` (localStorage key `invite.tour.v1`), `Tour` (spotlights `[data-tour]` targets), `TourStep`.
- `fit.ts` `useFit(root, blockSelector, limits, deps)`: layout fitting. Sets CSS `--fit` (zoom on listed text blocks) down to 0.55 in 0.94 steps until every leaf node is inside the box and clear of the floating buttons; reruns on ResizeObserver and `document.fonts.ready`. Each preset calls it, so the guest page is always one non-scrolling screen (portrait centred, landscape split left/right).
- `invited.tsx` `Invited`; `time-range.tsx` `TimeRange`; `calendar.ts` (`downloadCalendar` all-day `.ics`, `placeLine`, `mapsLinkFor`); `venue-map.tsx` (SSR-safe lazy wrapper) + `venue-map-leaflet.tsx` (react-leaflet, OSM tiles, drag disabled on touch); `look-picker.tsx` `LookPicker` (renders any preset's `lookOptions`); `sample.ts` (`sampleCard(preset, look)`, `SAMPLE_PARTY` "Silva Family", `NO_GUEST`).
- Previews/tours: `InvitationCard` iframes `/preview/<preset>?lite=1` (or `?print=1` for edit and print) and pushes `{type:"invite-preview", card, party}`; the full `/preview/<preset>` (no flags) is the real guest page with tour and map.
- Stale doc: `apps/web/.impeccable/surfaces/src-presets-beira-dusk.md` still describes a 3-screen snap-scroll Beira page; the code is the single-screen stage.

### MUST NOT change signature / behaviour (consumers across app, API, server PDF, tests)
1. `presets/types.ts`: `GuestPageProps`, `GuestPartyView`, `Preset`, `RsvpAnswer` (shape and prop names).
2. `presets/index.ts`: `PRESETS`, `presetFor`; `presets/look.ts`: `LookOption`, `LookChoice`, `Look`, `resolveLook`; each `config.ts`: `PRESET_NAME`, `LOOK_OPTIONS` (keys `backdrop`, `hour`, `music`, `palette` and their choice `value`s are persisted in saved cards), `resolveLook`.
3. Each `art.tsx` export: `GoldenGuestPage`, `BeiraGuestPage`, `CeylonGuestPage`, `SanniGuestPage`.
4. `stage.tsx`: `GuestStage`, `StageProps`; DOM hooks `data-tour="card|rsvp|more"`, classes `.stage*`, tone class names and `--st-*` variables (used by every preset CSS and by `Tour`).
5. `tour.tsx` (`useFirstVisit`, `Tour`, `TourStep`, key `invite.tour.v1`), `fit.ts` (`useFit`), `invited.tsx`, `time-range.tsx`, `calendar.ts` (`downloadCalendar`, `placeLine`, `mapsLinkFor`), `venue-map.tsx` (`VenueMap` props `lat,lng,label`), `look-picker.tsx` (`LookPicker`), `sample.ts` (`sampleCard`, `SAMPLE_PARTY`, `NO_GUEST`), `beira-dusk/music.ts` (`startMusic`, `Music`).
6. Preview protocol: route `/preview/$preset` with search `lite`, `print`; same-origin `postMessage` types `invite-preview` and `invite-preview-ready`; `InvitationCard` props (`card`, `party`, `aspect`, `mode`, `label`, `className`) and `REFERENCE_WIDTH = 390`, `CARD_ASPECT`.
7. `/print-sheet` hash payload (`PrintPayload`) and the `body[data-ready]` signal; `components/print-sheet.tsx` exports `SIZES`, `layoutFor`, `Sheet`, `PrintStyle`, `PrintPayload`. The server (`apps/server/src/print-pdf`, `POST /api/print-pdf`) renders this page headless.
8. Router contract: `/i/$clientId/$token` (token = `<partyId>.<secret>`), `/login?next`, `/invitations/new?preset`, `/invitations/$id/print?guest`, `/preview/$preset`, `/print-sheet`.
9. API shapes consumed by UI: `Card` / `cardSchema`, `PartyView`, `GuestParty`, oRPC procedure names (see section 5).

---

## 5. Data model the UI can show

**Card** (`packages/api/src/invites/card.ts`, `cardSchema`; `DEFAULT_CARD` is template copy from `docs/invite-v1-01.png`):
`hostMode` (parents | parent | families | host | none), `hostLine1` (80), `connector` (40), `hostLine2` (80), `requestLine` (120), `occasionLine` (160), `name1` / `name2` (1..40, required), `date` (ISO date), `timeFrom` / `timeTo` (20, free text), `subEvents[≤5] {label(60), time(20)}`, `venueName` (80), `city` (60), `rsvpContacts[1..5] {name(40), phone(24)}`, `rules` (400), `look` (Record<string,string>), `preset`, `allowGuestDesign` (bool; **the UI no longer exposes it**, grep shows no use in apps/web), `mapsUrl` (500), `venueGeo {lat,lng}|null`.
Defaults: BINURI & SAMEERA, "MR. XXX & MRS. XXXX", 2026-01-24, 9.30 AM to 2.30 PM, THE KINGSBURY / COLOMBO, one contact BINURI 077 1234 567, one sub-event "PORUWA CEREMONY 9.00 AM". Helpers used by every preset: `cardDateParts`, `hostBlock`, `formatTime`, `timeRange`, `joinPlace`, `tidyText`, `tidyHostLine`, `possessive`, `REQUEST_PHRASES`, `OCCASION_PHRASES`, `CONNECTORS`.

**Guest/party** (`invites/party.ts`, `store.ts`): `Party { id, eventId, displayName (1..80), invitedAs: single|couple|group, ageGroup: teen|adult|forties|elder|family|null, gender: female|male|null, seats (1 / 2 / group 1..50), seatLabel (≤80), rules (host note, ≤500, shown on the guest card), locale en|si, shared, opens, firstOpenedAt, lastOpenedAt, rsvp: pending|yes|maybe|no, confirmedSeats, revoked }`; `PartyView` adds `status` (created|shared|opened|responded|revoked), `guestPath` (server rebuilds the private link from an HMAC; never stored), `createdAt`. Host UI today shows: avatar (age group + gender + couple), name, seats, seat label, one status badge, link actions. **Not shown anywhere in the host UI**: `opens` count, `firstOpenedAt` / `lastOpenedAt`, the guest `rules` note, age group as text, `confirmedSeats` per guest, `invitedAs`.
Host status mapping (`components/guest-status.tsx`): revoked > rsvp yes "Confirmed" / maybe "Maybe" / no "Declined" > opens>0 "Awaiting reply" > shared "Not opened" > "Not shared".
Guest-visible subset (`GuestParty`): displayName, invitedAs, ageGroup, seats, seatLabel, rules, locale, rsvp, confirmedSeats. The guest page shows only displayName, ageGroup, seats, seatLabel, rules, plus the current answer.

**Usage meter** (`invites/meter.ts` `computeMeter(parties)`): `allottedSeats`, `confirmedSeats` (headline), `openedSeats`, `maybe`, `no`, `notOpened`, `notShared`, computed client-side from `parties.list` (polled every 10 s). The UI only renders "N of M seats confirmed" + a progress bar + a "What do these mean?" popover; the other counters are computed but unused by `HostMeter`. Invitation list tiles compute `useSummary` (replied / total + status badge) from `parties.list` per tile (N+1 requests, fine for the mock).

**oRPC surface** (`packages/api/src/routers`): `invitations.{templates,list,get,create,save,remove,resolveMaps}` (protected), `parties.{list,create,markShared,revoke}` (protected), `meter.get` (protected, unused by web), `invite.{resolve,recordOpen,rsvp}` (public), `healthCheck`. Server also exposes `GET /api/methods`, Better Auth under `/api/auth/*`, `POST /api/print-pdf`; `/rpc/*` and `/api/*` require the web origin.

**Guest-side rules** (never print real tokens):
- Link: `/i/<clientId>/<partyId>.<secret>`. `parseLinkToken` splits at the first dot (base64url has none); missing parts render the generic `Closed` page. Secret = HMAC-SHA256(key, `${clientId}:${partyId}`) recomputed per request; only the party id is stored, rotating the key revokes all links. Wrong secret, unknown or revoked party all return `{state:"closed"}` (no leak).
- RSVP validation (`setRsvp`): `yes` requires an integer `headCount` in 1..seats else `INVALID_INPUT` ("Please enter how many people are coming") / `SEATS_EXCEEDED`; `maybe` / `no` zero the confirmed seats; calling again replaces the answer; revoked parties raise `REVOKED`. Zod: `status` enum yes|maybe|no, `headCount` int optional.
- Rate limits (`routers/guest.ts`, D1 fixed window, key = sha256(`action:clientIp`), 60 s window): `resolve` 240 per window, `rsvp` 60 per window, error `TOO_MANY_REQUESTS` "Too many requests. Try again in a minute."; `recordOpen` is not throttled; the loader skips the request on the server so SSR does not consume the shared IP budget.
- Open counting: one `recordOpen` per page view (ref guard in `Open`).

---

## 6. Styling foundation

- **Tailwind 4** via `@tailwindcss/vite`; `packages/ui/src/styles/globals.css` imports tailwindcss, `tw-animate-css`, `shadcn/tailwind.css`, declares `@source` for `apps/**` and `packages/ui/src`, and holds the shadcn neutral tokens (light and `.dark`, DM Sans, `--radius: 1rem`). `html` is hard-coded `class="light"`; `next-themes` is a dependency but there is no dark mode in the host app.
- `apps/web/src/index.css`: imports ui globals, `@fontsource-variable/fraunces`, `@fontsource-variable/inter`, `styles/tokens.css`; defines the `.sk` shimmer skeleton (transform based, reduced-motion safe).
- `apps/web/src/styles/tokens.css`: host tokens under `.host-app` (background `oklch(.975 .014 85)`, surface, surface-raised, border, border-strong, text, text-muted, text-placeholder, primary terracotta `oklch(.54 .16 35)`, primary-hover/-soft/-foreground, accent-gold(-text), success/warning/danger (+soft), focus-ring, overlay) plus legacy aliases (`--foreground`, `--card`, `--muted`, `--accent`, `--ring` ...), layout vars `--header-h` (3.5 rem / 4 rem from md), `--page-gutter`; `@theme inline` colour mapping; `@theme` radii (pill, xl .875, 2xl 1.25, 3xl 1.75 rem), shadows (raised / overlay / sheet), type tokens (`text-display`, `text-section`, `text-body`, `text-label`; `--font-display` Fraunces Variable, `--font-body` Inter Variable + Noto Sinhala/Tamil fallbacks), motion tokens (150/200/250 ms, ease-out `cubic-bezier(.2,.7,.2,1)`), focus ring, global reduced-motion override, root font-size scaling.
- **Fonts loaded**: Fontsource only, no `<link>`: `@fontsource-variable/dm-sans` (root, still used by the packages/ui token layer and unstyled fallbacks), `@fontsource-variable/fraunces`, `@fontsource-variable/inter` (index.css), per preset `@fontsource/cormorant-garamond` 400/500, `@fontsource/gloock` 400, `@fontsource/hanken-grotesk` 400/600/800 (latin subsets). Installed but unused: `@fontsource-variable/geist-mono`. Display serif (Fraunces) used on host for h1-h3 and titles. Bodoni Moda / Source Serif 4 (Main's v2 direction) are **not installed**.
- **Icons**: `lucide-react` only (`size-5` default in host, 1.8 stroke on tab bar). Provider logos (Google, GitHub) are inline SVG in `login.tsx`; brand mark is inline SVG in `components/brand.tsx`.
- **Docs**: `DESIGN.md` (frontmatter tokens + map; currently being rewritten by Main, mtime 2026-12-13 13:47), `.impeccable/design-full.md` (v1 full system: ivory/terracotta/Fraunces+Inter, one primary action per screen, tab bar and `FlowBar`, three shadows, radii scale, Base UI primitives, `/design` showcase), `.impeccable/design-direction.md` (Main's v2 "Sandakada" direction: lime-washed ground, Bodoni Moda + Inter + Source Serif 4, 4/8/12/16 radii, hairline borders, moonstone bands, per-screen layouts), `PRODUCT.md` (users: Sri Lankan couples on phones + guests via WhatsApp aged teen to elder; locked identity "warm ivory, terracotta, dark-brown text, gold card accents, serif display + Inter, cartoon guest avatars; existing card artwork stays"; no pictures on guest pages; music opt-in only; English now, Sinhala planned), `apps/web/.impeccable/{surfaces,questions,mocks,review}` (stale Beira surface doc and an unrelated direction roll), `docs/audit/{ui-audit,redesign-audit,perf,security-audit}.md` and old before/after screenshots under `docs/audit/{before,after,qa,prod}` (untracked).

---

## 7. Assets

`apps/web/public/` contains only `robots.txt` and `age/` (11 SVG avatars, all `viewBox 0 0 704 704`, mtime 2026-11-25/26, Open Peeps by Pablo Stanley via DiceBear, CC0, `CREDITS.txt`): `teen.svg` (neutral teen), `teen-m.svg`, `adult.svg` (neutral adult), `adult-f.svg`, `forties.svg`, `forties-f.svg`, `elder.svg`, `elder-m.svg`, `family-a.svg`, `family-b.svg`, `family-c.svg` (cartoon heads/shoulders used by `AgeAvatar`; group variants for family/couple). No favicon, no OG image, no web fonts or audio files (Beira music is synthesised). Preset art is all inline SVG/CSS.
Other folders: `tmp-illus/` (untracked scratch: 12 candidate avatar SVGs lorelei / notionists / open-peeps x teen/adult/forties/elder + two comparison HTML sheets), no `assets/` directories anywhere.
**Recently added "new assets" were not found as files in the app.** Newest non-source images are 14 gitignored chat attachments in `.cloud-attachments/*.webp` (2026-11-26 to 11-27; VP8X, 1600x1000 and similar, 15-114 KB): they are the user's UI screenshots, e.g. print dialog landscape preview (A4 golden caller clipped, name wrapping "SAMEER / A", blank-template line), print dialog on Beira, a date picker popup (black selected-day circle and neutral greys, off-palette), the Design chooser dialog. [INFERENCE] If the user dropped new brand images/fonts elsewhere (Figma file "Shoot & Grow ..." is the only other Chrome tab, unrelated), they have not reached this repo; ask Main/user for the path.

---

## 8. Rendered audit

Tooling: Chrome (system, headless, CDP) at 1440x900, 834x1112 (tablet), 390x844 (mobile, mobile emulation) against `vite dev` on :3001 with a mock API (sample party names, one fake signed-in session "Tenu Mock"). Real backend not available, so data-dependent screens show mock data only; mutations were not exercised. Full-page PNGs: `<screen>-<width>.png`. Artifacts to ignore: in full-page captures the fixed tab bar / action bar appears mid-image (capture stitching); the first guest page view always shows the first-visit tour; the mock returns the same party list for every invitation so every tile says "0 of 7 replied".
Automated metrics (all 3 widths, all routes): **no console errors or failed requests on any route**; no horizontal overflow except `/` at 834; no text below 13.5 px on host screens; host min text is 14 px.

File index (`.impeccable/screens/before/`): `landing-{1440,834,390}`, `login-*`, `login-design-*` (`?next=/invitations/new?preset=beira-dusk`), `home-in-*` (signed in), `invitations-*`, `new-*`, `manage-*` (`/invitations/inv1`), `edit-*`, `print-*`, `profile-*`, `design-*`, `notfound-*`, `guest-closed-390`, `preview-<preset>-{1440,834,390}` and `preview-<preset>-card-*`, `guest-{golden,beira}-{card-390,card-1440,card-landscape-844x390,rsvp-390,info-390,info-1440}`, `guest-golden-tour-390`, `prototype-<preset>-390`, `print-sheet-1440`, `landing-newdialog-1440`.

### Per screen: concrete problems
**Landing `/` (signed out)**
- 834 px: horizontal overflow (scrollWidth 873 vs 834). The `DesignFan` hero cards extend past the right edge and the third card is cut off (`landing-834.png`).
- Hero is a plain heading + sentence + one button beside a fan of live cards; at 1440 it leaves ~120 px empty on the left and the fan sits high, so the first fold reads as two unrelated halves. The h1 "Your invites, all together" is generic and says nothing about weddings or Sri Lanka; no sign of the moonstone / heritage brand story.
- The gallery below repeats a primary terracotta "Use this design" pill under all 4 cards (four equal primaries compete; only one primary action per screen is the stated rule). "Traditional Golden Caller" wraps onto two lines and pushes its blurb and button out of line with the others.
- Card thumbnails render at the lite size, so the real text on them is 5-6 px and reads as noise; thumbnails are blank grey until the iframe boots (no art placeholder), a flash of 4 empty rounded rectangles at load.
- 390: four full-width single cards stack to ~3200 px; no comparison, a lot of scrolling before the user can choose; section header "4 to choose from" is dead weight.

**Login `/login`**
- Works at all widths, no overflow. At 1440 the form column and the preview sit in the middle of a very empty page (big top and bottom void), no brand heading, no mention of what the product is. The brand mark is an unlabelled small icon. Two equal-weight white outline provider buttons (no hierarchy). Error state EmptyState sits inside the narrow column. On mobile the card preview is removed entirely (only desktop sees the chosen design), so the "design carried through sign-in" idea is invisible to phone users (most users).

**Home, signed in**
- "Welcome back, Tenu" is a full h1 followed by two more serif h2s ("Continue where you left off", "Start another invitation") all at similar visual weight; three stacked serif headings before any content.
- The resume card is 863 px wide and left-hugging inside a 1241 px column (unbalanced, empty right third). Its thumbnail is ~160 px wide so the card text is illegible.
- Tiles repeat the landing gallery below (signed-in users see the template gallery again, with four primaries).

**Invitations `/invitations`**
- Tiles at 1440 take only 2 of 4 columns for two invitations, leaving the right half empty; with the 9:16 thumbnails the tile is 700 px tall. Description copy says "Open Configure" but the button is labelled "Configuration" (copy mismatch). "Configuration" with a sliders icon is also vague next to a separate Edit action in the menu hierarchy; the tile has no direct "Add guests" or "Edit". Status badge says "Shared" (a mock artifact aside, the badge text vocabulary differs from the guest statuses). The overflow "..." button sits on top of the card art, covering the artwork's top-right.

**New invitation**
- Bottom action bar covers the second line of every design description at 1440 viewport (content under fixed bar in the first screen, see `new-1440.png`; pad is applied but cards are tall). Picker cards select by border + tint only (selected check is below the fold). At 390 the grid is 2 columns of ~170 px wide cards so the live previews (and the labels, which wrap into 4-6 lines at 112.5 % root size in the Design dialog) are tiny.

**Manage `/invitations/$id`**
- Strong content but flat: the preview thumbnail is small and detached (9-11 rem on mobile), card name and date sit above it; actions "Add guest" (primary), "Edit card", "..." fine.
- The meter shows only "3 of 15 seats confirmed" + bar; maybe / declined / not-opened counts exist in `computeMeter` but are never shown, and no opens or last-opened time appear anywhere. Statuses are only explained in a popover.
- Filter chips scroll horizontally with a hard clip ("Not sha") and no fade or arrow; at 390 the chips show only 3 labels. The chip strip's buttons are what the overflow metric flags.
- At 390 the guest list pushes the badge row below the name, each row ~95 px; the avatar is 48 px; the three icon buttons (Copy, Share, More) are 44 px but visually identical, no labels (copy-link is the primary guest action).
- Guest rows do not show the guest's note or age group; the "Show link" dialog prints the full URL (host-only, expected).

**Edit `/invitations/$id/edit`**
- At 1440 the form is a long single column with 5 inputs per row mix (name pair, date, times, venue/city, maps) and uneven field widths (date picker 320 px beside nothing); the live preview is a small sticky card far right with ~290 px between. The sticky bottom FlowBar visually bisects the page when scrolling.
- At 390 there is no live preview at all (hidden behind a "Preview" button in the bar, a full-screen modal), so the editor loses its main feedback loop on phones, the primary device.
- Customize rows (Hosts, Wording, Event schedule, Guest greetings, Design, Look) are uniform chevron rows each opening a dialog; "Look" and "Design" are separate yet related. The date picker popup (packages/ui motion) uses neutral black/white (black selected circle, grey headers), clashing with the warm host palette (see the user's `.cloud-attachments` screenshot).

**Print `/invitations/$id/print`** (dialog)
- Preview at 1440 is ~230 px wide inside a 1080 px dialog: small, and the dialog leaves large blank bands. For landscape A4 the user's screenshots show the preview clipped on the right edge and the golden caller landscape layout wrapping "SAMEER / A" and an overlapping dot on "AM". The `/print` page also renders only a bare "Back to invitation" link behind the modal, and has no `<h1>` (dialog title only).

**Profile**: bare card with name/email and Sign out; `max-w-xl`, left aligned, huge void at 1440; no avatar, no account/security info, no link to guests or help.

**404**: dashed-border card is fine; copy good.

**Guest page (all presets, `/i/...` and `/preview/...`)**
- **`Closed` state (`/i/<c>/<bad-token>`)** is unstyled: white background, tiny default-font grey sentence "This invitation is not available.", no brand, no instruction (e.g. ask the host for a new link). It is the most likely page for a revoked or mistyped WhatsApp link.
- First-visit tour opens on every fresh browser; at 1440 the tooltip lands in the middle of the artwork covering the names (golden / sanni), at 390 it covers the host lines. Steps are 3 modal steps for a one-screen card.
- Floating "Will you attend?" pill + info button sit on top of the art. At 390 they cover the "Invited ... seats" line on golden/beira unless `useFit` shrinks the content (it does, 0.55 min, so small text).
- Small type on phones: 8.9 px, 11 px, 11.2 px, 11.7 px, 12.5 px text appears on the golden (headline "FOR SILVA FAMILY", occasion line) and beira cards at 390; the golden "ON THE OCCASION OF THE MARRIAGE OF THEIR CHILDREN" and sub-event lines are 11-12 px in a design meant for elders. Landscape phone (844x390): beira shows 12 text nodes below 13.5 px (8.5 to 11.3 px) and the date line collides with the request line.
- Golden at 1440: ~35 % of the width is empty gutter; names are modest relative to the screen; "Invited Silva Family · 4 seats / · Hall B, table 4" wraps leaving an orphan "· " at the start of the second line.
- Sanni at 1440 and 834: the "Dear Silva Family," salutation is clipped against the top edge of the card (touching the rounded corner), and "MR. & MRS. PERERA TOGETHER WITH MR. & MRS. SILVA" runs on as one wrapped line ending with an orphaned "MR. &" (`preview-sanni-tiles-1440.png`).
- Info sheet (all presets): good content, but the Leaflet map shows default zoom controls (30x30, under 44 px) and OSM attribution (~11 px); tabs are in a pill with the active one dark; "No reply yet" badge uses a low-contrast outline. RSVP sheet: three equal outlined buttons (Yes / Not sure / Can't make it), no primary emphasis; the confirmed state is a thank-you line. `pending` is only shown as button loading state.
- The three preset sheets use different tone classes but the sheet chrome fonts are Hanken Grotesk regardless of preset, mixing with Cormorant on golden.

**`/preview/<preset>`** (full page): identical to the guest page, includes the tour; used by the app only via iframes. The `lite=1` render hides the CTA bar, so thumbnails contain the artwork only.
**`/prototype/<preset>`** (dev only): floating "Prototype controls" 123x32 px button (below 44 px), DM Sans from the packages/ui layer; otherwise the same stage.
**`/print-sheet`** (1440, A5 with bleed marks, 2 sheets): renders sheets stacked on the grey page with crop marks; no console errors.
**`/design`**: showcase renders; 10 native inputs report 1x1 (visually hidden radio/checkbox inputs, expected). The Colour roles swatches and type specimens still show Fraunces.

### Cross-cutting issues (ranked)
1. Home and landing repeat four equal terracotta primaries; signed-in home duplicates the template gallery already available in New invitation.
2. Live thumbnails are iframes of the lite guest page scaled down by CSS: text on every thumbnail is ~5-6 px and not legible; blank grey placeholders before they boot.
3. Mobile editing has no live preview (modal only); mobile login hides the design preview.
4. Guest-facing small text (8.9-12.5 px) from presets and `useFit`; tour tooltip placement over artwork.
5. `Closed` guest state and `/prototype` controls inherit the shadcn neutral / DM Sans layer, not the brand.
6. Host data surfaced thinly: only confirmed seats; opens, last-opened, maybe / declined / not-opened counts, notes and age group are computed or stored but not displayed.
7. Host UI is one visual register (ivory + terracotta + serif headings + pills + 3xl rounded cards) with little hierarchy: every screen has a serif h1 plus serif h2s of similar weight.
8. packages/ui motion date picker popup is off-palette.
9. Hard-coded rem scaling to 106 / 112.5 % makes dialogs and the design chooser very large at 1440+ (design chooser labels wrap to 4-6 lines in the user's screenshot).
10. No automated visual or browser test coverage; format check is all-red due to line endings.
