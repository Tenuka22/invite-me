# Invite Me · design direction (v2, "Sandakada")

Status: direction only. No app source changed. Figma is not populated (see Blocked).

## 1. Concept

**Sandakada: moonstone paper.** The Sinhalese moonstone (sandakada pahana) is carved in concentric bands that step down to the threshold. Invite Me borrows that structure: a lime-washed ground, thin concentric hairline bands as the only geometric ornament, and a single laterite accent. The product should feel like a stationer's proof sheet crossed with a premium scheduling tool.

Lineage kept from v1 (PRODUCT.md locked identity): warm ivory ground, dark brown ink, laterite red primary, gold as a hairline accent, serif display for names and titles. What changes, and why:

| Change | From (v1) | To (v2) | Why |
|---|---|---|---|
| Display serif | Fraunces | Bodoni Moda | Fraunces is on the generic-AI list and reads as a template. Bodoni's high-contrast strokes match the editorial trail-poster reference in PRODUCT.md. Fraunces stays only inside the Sanni Tiles and Ceylon Block Print presets, which own their art. |
| Ground | warm ivory, hue 85 | lime-washed white, hue 100, lower chroma | Closer to the lime-wash reference; reads cleaner at 1440px and keeps guest cards distinct from host chrome. |
| Ornament | none | concentric hairline bands (moonstone), max one per screen | Gives the heritage reference a structural role instead of decoration. |
| Radii | pills and 1.75rem cards | 4 / 8 / 12 / 16px for host; pill kept only for the guest primary action | Crisp stationery edges. Over-rounded cards are on the anti-list. |
| Shadows | raised / overlay / sheet | hairline border first; one overlay shadow | Luxury stationery is flat with rules, not floating cards. |
| Sans | Inter | Inter (kept) | Tabular figures and legibility at small sizes matter more than novelty. |

Modes: **Host = Operate** (dense, scannable, one primary action per screen). **Guest = Experience** (the card is the page, one answer to give, large type, no chrome competing with the preset).

## 2. Type system

Fontsource packages (all OFL, free, npm-verified at 5.3.x):

| Role | Family | Package | Used for |
|---|---|---|---|
| Display | Bodoni Moda (variable, opsz + wght) | `@fontsource-variable/bodoni-moda` | Page titles, card names, hero. Size ≥ 28px only (hairlines break below that). |
| Editorial | Source Serif 4 (variable) | `@fontsource-variable/source-serif-4` | Guest-facing prose (rules, thank-you lines), host empty-state paragraphs. |
| UI / data | Inter (variable) | `@fontsource-variable/inter` | All host UI, labels, tables, buttons, numerals (`tabular-nums`). |

Preset fonts are not part of the system: Cormorant Garamond (Golden Caller), Gloock (Beira Dusk), Fraunces (Sanni Tiles, Ceylon Block Print) and Hanken Grotesk (guest stage chrome) remain in their presets. The stage chrome moves to Inter so it matches the host app.

Sinhala/Tamil: out of scope for v2 (English copy only). Planned fallback when needed: `@fontsource/noto-sans-sinhala`, not installed yet.

Scale (rem; base 16px; root scales to 106.25% at ≥48rem and 112.5% at ≥90rem as today):

| Token | Size / line | Weight | Face |
|---|---|---|---|
| display-xl | clamp(2.5rem, 1.6rem + 3vw, 4rem) / 1.02 | 400 | Bodoni Moda, opsz max |
| display | clamp(1.875rem, 1.5rem + 1.2vw, 2.5rem) / 1.1 | 400 | Bodoni Moda |
| section | 1.375rem / 1.3 | 500 | Inter |
| body | 1rem / 1.6 | 400 | Inter |
| editorial | 1.125rem / 1.65 | 400 | Source Serif 4 |
| label | 0.875rem / 1.4 | 500 | Inter, tracking 0.01em |
| caption | 0.8125rem / 1.4 | 500 | Inter (never below 13px) |

Rules: no uppercase body text; uppercase tracking only for the 13px eyebrow on guest pages. Numbers in Inter tabular.

## 3. Colour tokens (oklch)

### Host (Operate)
| Token | Value | Note |
|---|---|---|
| background | oklch(0.976 0.01 100) | lime-washed white |
| surface | oklch(0.995 0.005 100) | cards, sheets |
| border | oklch(0.9 0.012 90) | hairline rules, the default separator |
| border-strong | oklch(0.62 0.02 80) | inputs at rest |
| text | oklch(0.24 0.02 45) | ebony brown ink |
| text-muted | oklch(0.46 0.02 55) | secondary, passes 4.5:1 on background |
| primary (laterite) | oklch(0.55 0.16 34) | one primary action per screen |
| primary-hover | oklch(0.5 0.16 34) | |
| primary-foreground | oklch(0.985 0.005 100) | |
| accent (tropical green) | oklch(0.42 0.07 160) | active tabs, confirmed |
| accent-soft | oklch(0.94 0.03 160) | |
| gold (hairline only) | oklch(0.72 0.1 85) | rules and moonstone bands, never text |
| success | oklch(0.42 0.07 160) | same as accent; always with icon + label |
| warning | oklch(0.5 0.11 70) / soft oklch(0.95 0.05 85) | |
| danger | oklch(0.5 0.17 27) / soft oklch(0.95 0.03 27) | |
| focus-ring | oklch(0.45 0.13 35) | 2px outline, 2px offset |
| overlay | oklch(0.2 0.02 45 / 0.4) | |

Contrast: text on background ≥ 13:1; text-muted ≥ 4.5:1; primary-foreground on primary ≥ 4.5:1 (verify in build; do not assume).

### Guest, house frame (unbranded and error screens)
Same palette as host (lime-washed white, ebony ink, laterite). Used only where no preset is present: expired/closed link, not-found, print preview chrome.

### Guest, preset frame
The chrome (CTA, answer sheet, footer, status line) reads the preset's own tone variables (`--st-bg`, `--st-ink`, `--st-accent`, `--st-gold`), already defined per preset in `presets/stage.css`. Chrome must not introduce a fixed colour. Tone classes stay: golden-ivory, golden-rose, golden-midnight, golden-emerald, beira. Ceylon and Sanni keep their own art colours.

## 4. Spacing, radii, shadows
- Spacing: 4px base. Scale 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96. Section gap 48 (desktop) / 32 (tablet) / 24 (mobile).
- Radii: `sm` 4px (badges, chips), `md` 8px (inputs, buttons, menus), `lg` 12px (cards, panels), `xl` 16px (sheets top corners), `pill` for the guest primary action only.
- Shadows: none by default; `overlay` for menus, dialogs, sheets only: `0 12px 32px -12px oklch(0.2 0.02 45 / 0.25)`.
- Borders are the primary separator (1px `border`).

## 5. Motion
- Durations: fast 150ms, base 200ms, slow 250ms (existing tokens kept). Guest reveal 900ms once.
- Easing: `--ease-out: cubic-bezier(0.2, 0.7, 0.2, 1)`. Sheets and menus use a spring (`motion`): stiffness 320, damping 36, mass 1.
- Host: state changes only (tab underline, toasts, counter tick). No entrance choreography in lists.
- Guest: the card resolves once (fade + 8px rise, 900ms). Answer buttons press at scale 0.98 (120ms). No looping or autoplay.
- Music: never autoplays with sound. Play is an explicit user action (existing rule).
- Reduced motion (`prefers-reduced-motion: reduce`): all transforms and springs removed; opacity crossfade ≤150ms; guest reveal becomes a plain fade. The existing global reduced-motion rule in `tokens.css` stays and is extended to springs.

## 6. Iconography
- Single library: `lucide-react` (already the only icon library in the app).
- Default stroke width 1.5 (set once through the icon wrapper), 20px in host, 24px in guest actions.
- Icons always paired with a text label for status and actions; icon-only buttons need an `aria-label` (existing rule).
- No custom illustration. Preset art stays exactly as shipped.

## 7. Per-screen layouts

Breakpoints: mobile 390 (base), tablet 834 (≥48rem), desktop 1440 (≥90rem). Host content column max 72rem.

### Host (Operate)

**Landing / sign-in (`/`, `/login`)**
- 1440: two columns, left: display headline + one sentence + primary action; right: a 360px card preview on a hairline frame with moonstone bands behind it. Preset gallery below the fold as a 3-column list of rows (name, blurb, "Use this design"), not a card grid.
- 834: single column; preview 280px, centred; gallery as 2 columns.
- 390: headline 2.5rem; preview 240px; gallery single column rows; sign-in buttons full width stacked.

**Invitations list (`/invitations`)**
- 1440: table-like list: name, date, venue, replies (seat meter), updated, row action arrow. Filter row above (search, status). Primary "New invitation" top right.
- 834: same rows with the replies meter under the name; search full width.
- 390: rows become stacked blocks; top bar + bottom tab bar; "New invitation" in the action bar.

**New invitation (`/invitations/new`)**
- 1440: preset picker as a horizontal row of 4 previews (each a 9:16 frame at 200px), selected preset outlined in primary; bottom action bar with "Create invitation".
- 834: 2×2 preview grid.
- 390: one preview at a time (horizontal snap scroll); action bar pinned.

**Edit card (`/invitations/:id/edit`)**
- 1440: two columns: left form in sections (Essentials, Date and time, Venue, Customise, Rules); right sticky preview (9:16, 360px). Sections are a progress rail, not gates: any section can be opened and saved at any time. (The brief asked for a stepper; PRODUCT.md lists wizard-heavy forms as an anti-pattern. This is the compromise. Open question below.)
- 834: form only; preview in a collapsible panel at top (320px), toggled.
- 390: form only; preview as a full-screen sheet from the action bar.

**Invitation detail (`/invitations/:id`)**
- 1440: header (name, date, venue) with actions: Edit card (secondary), Add guest (primary), menu (Print or PDF, Duplicate, Delete). Below: left column the replies meter and guest list with filter chips; right column card preview and print/share shortcuts.
- 834: single column: meter, guest list; preview as a dialog from header.
- 390: meter, then guest list (search, filter chips horizontally scrolling); "Add guest" in action bar.

**Guest list row**
- Name, seats, status with icon and label (never colour-only), last reply time; row action via menu. Tap target ≥ 44px.

**Print (`/invitations/:id/print`)**
- 1440: sheet preview left (scaled), settings right (size, orientation, crop marks, Print or PDF). 
- 834: preview top, settings below.
- 390: settings first, preview second; print action in action bar.

**Profile (`/profile`)**
- Single column at all widths: account details (email, name), sign out secondary. Nothing else.

### Guest (Experience)

**Invitation (`/i/:clientId/:token`)**
- 1440: centred preset card at max 440px wide on the preset backdrop; party line and answer control beside it (answer as a 3-button row under the card). No footer chrome except "InviteMe" / "Built by Tenu22".
- 834: card 400px centred; answer row full width under card.
- 390: card full width with 16px margin; answer as three stacked full-width buttons (3.75rem tall, pill); footer at bottom.
- Answer sheet (after tapping CTA): bottom sheet at 390, centred 440px dialog at 834/1440. Head count stepper with ≥ 48px controls.

**Answered state (status line)**
- Shows icon + label + short line (e.g., "Coming · Change"). Thank-you copy uses Source Serif 4 at editorial size.

**Closed / expired / not found (house frame)**
- Centred, single line: "This invitation is not available." No preset art, no CTA except back to home (if any). Same at all widths; max 36ch.

**Music (preset with `music: offer`)**
- Explicit toggle in the chrome, labelled "Play music". Off by default. No autoplay.

**Guest tour (existing `Tour`)**
- Overlay anchored to `data-tour` targets; max three steps; skip always available; never blocks the answer control.

## 8. Figma component → code mapping

Figma is not populated yet (blocked). This table is the mapping to use once Figma is available.

| Figma component | Code file |
|---|---|
| Button (primary, secondary, ghost, icon) | `apps/web/src/components/ui/button.tsx` (`buttonStyles` for Links) |
| Field (text, date, textarea) | `apps/web/src/components/ui/field.tsx` (verify name in tree), `components/ui/date-picker` via `packages/ui/src/components/motion/date-picker` |
| Card / CardHeader / CardFooter | `apps/web/src/components/ui/card.tsx` |
| Dialog / Sheet / AlertDialog | `apps/web/src/components/ui/dialog.tsx`, `packages/ui/src/components/motion/bottom-sheet` |
| Menu / Tabs / FilterChips | `apps/web/src/components/ui/menu.tsx`, `packages/ui/src/components/motion/tabs`, `components/filter-chips` (verify) |
| Progress / HostMeter | `apps/web/src/components/ui` (Progress), `components/host-meter.tsx` |
| Toast | `apps/web/src/components/toaster.tsx` |
| Status pill (guest statuses) | `apps/web/src/components/guest-status.tsx` |
| Guest row | `apps/web/src/components/guest-row.tsx` |
| Guest list + search + filter | `apps/web/src/components/guest-manager.tsx` |
| Invitation tile (list) | `apps/web/src/components/invitation-tile.tsx` |
| Invitation card (preview, print) | `apps/web/src/components/invitation-card.tsx` |
| Host shell (top bar, tab bar, action bar) | `apps/web/src/components/host-shell.tsx`, FlowBar |
| Print sheet | `apps/web/src/components/print-sheet.tsx`, `print-dialog.tsx` |
| Guest stage chrome (CTA, sheet, footer) | `apps/web/src/presets/stage.tsx`, `presets/stage.css` |
| Guest tone variables | `apps/web/src/presets/stage.css` (`--st-*`) |
| Host tokens | `apps/web/src/styles/tokens.css` |
| Global base | `apps/web/src/index.css` |
| Presets (art, fonts) | `apps/web/src/presets/*/` (do not restyle) |
| Routes | `apps/web/src/routes/**` as listed in section 7 |

Note: a few file names above are marked "verify" because they were not all read in full; confirm with `ls` before wiring.

## 9. Blocked and open

- **Figma blocked.** The Figma MCP returned HTTP 401 (OAuth not completed). Unblock: run `/mcp reauth figma` in the Omp UI, or mount with a token: `o2ctl mcp mount figma --url https://mcp.figma.com/mcp --token <token> --replace`. Figma skills are not installed locally. Penpot MCP was not used as a substitute. Nothing was written to the Figma file "Invite Me".
- **Impeccable launcher unavailable.** The engine binary download from GitHub failed, so the concept-seed roll and comp round did not run. This direction was written from PRODUCT.md, DESIGN.md and the code.
- **Open questions:** (1) Confirm the three Figma page names. (2) Accept the display-font change from Fraunces to Bodoni Moda for host. (3) Accept identity evolution (lime-white ground, radii reduction). (4) Stepper vs progress rail on the edit screen. (5) Sinhala/Tamil support timing.
