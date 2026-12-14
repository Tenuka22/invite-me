---
name: Invite Me — "Lime-wash" (v3)
description: Bawa's lime-washed wall around a loud garden. The host app is the quiet wall; the invitation artwork is the garden. Laterite for what you can do, brass for what belongs to the invitation, three status hues for what guests said.
source-of-truth: packages/ui/src/styles/globals.css
colors:
  background: "oklch(0.972 0.006 95)"
  surface: "oklch(0.993 0.003 95)"
  surface-raised: "oklch(0.998 0.002 95)"
  sunken: "oklch(0.948 0.008 95)"
  border: "oklch(0.9 0.008 95)"
  border-strong: "oklch(0.6 0.012 95)"
  text: "oklch(0.21 0.012 70)"
  text-muted: "oklch(0.45 0.012 70)"
  primary: "oklch(0.5 0.14 38)"
  primary-soft: "oklch(0.95 0.03 40)"
  ceremony: "oklch(0.74 0.11 82)"
  ceremony-text: "oklch(0.48 0.09 75)"
  success: "oklch(0.45 0.09 158)"
  warning: "oklch(0.53 0.12 62)"
  danger: "oklch(0.5 0.17 22)"
typography:
  sans: "Yaldevi Variable (Latin + Sinhala), Noto Sans Tamil Variable, system fallbacks"
  ceremony: "Abhaya Libre 500/700 (Latin + Sinhala) — couple names and invitation titles only"
  scale: "caption 12 · label 14 · body 16 · lead 18 · title 20 · heading 24 · display 32 · display-lg 40"
rounded: { sm: "4px", md: "8px", lg: "12px", xl: "16px", full: "avatars, switch, chips, guest CTA" }
elevation: { overlay: "menus, popovers, toasts, command palette", sheet: "bottom sheets" }
motion: { fast: "120ms", base: "200ms", slow: "280ms", sheet: "420ms", ease-out: "cubic-bezier(0.2,0.7,0.2,1)" }
breakpoints: { mobile: "< 768px", tablet: "768–1023px", desktop: ">= 1024px" }
---

# Invite Me design system — "Lime-wash"

Tokens live in one file: `packages/ui/src/styles/globals.css`. Primitives live in one library: `packages/ui/src/components`. App-specific blocks live in `apps/web/src/components`. The living style guide is `/design-system`. Component states: `docs/design-system/components.md`. Accessibility rules: `docs/design-system/accessibility.md`.

## Direction

**Lime-wash.** In Geoffrey Bawa's houses the walls are plain lime-wash so the garden can be loud. Here the host app is the wall and the invitation is the garden. Chrome stays near-white, warm and flat. Colour is spent on three jobs only:

| Job | Colour | Used on |
|---|---|---|
| What you can do | **Laterite** `primary` | Primary buttons, current nav item, links, focus ring |
| What belongs to the invitation | **Moonstone brass** `ceremony` | Thumbnail frames, the send moment, the RSVP flourish, the moonstone ornament |
| What guests said | **Green / ochre / ink-grey** status | Coming, undecided, not coming. Always with an icon and a word |

The one ornament is the **moonstone** (sandakada pahana): concentric hairline rings, at most one per screen, on empty states, the closed-link page and ceremonial dividers. The boldness goes in one place: the invitation itself, shown as a legible static poster with the couple's names in Abhaya Libre. Everything around it stays quiet.

Why not a generic dashboard: Cloudflare gives us structure (sidebar, context bar, dense tables, command palette), not its blue-grey brand. Why not a generic "warm cream + serif" page: the UI face is a Sri Lankan sans, the ground is lime-wash (greyer than cream), and the serif is used only for the couple's names.

## Modes

- **Host app = Operate.** Task first, familiar patterns, one primary action per screen, density that scales with the screen.
- **Guest invitation = Experience.** Untouched in spirit: preset artwork, preset fonts and serif display stay. The guest page never goes dark and never shows host chrome. It only borrows the shared sheet, tabs and badge primitives, which it re-themes through its preset tone class.

## Layout per device (one IA, three shells)

| | Mobile < 768 | Tablet 768–1023 | Desktop ≥ 1024 |
|---|---|---|---|
| Navigation | Bottom tab bar (≤ 5 slots, centred Create action) | Icon rail sidebar (`--rail-w`, labels in tooltips) + top bar | Full sidebar (`--sidebar-w`, grouped) + top context bar |
| Page title | Large title in the page, back link | Title + breadcrumbs | Breadcrumbs in top bar, title in page header |
| Primary action | Docked `ActionBar` above the tab bar (thumb reach) | Page header, right | Page header, right |
| Lists | `ListRow` feed, one primary action + overflow | `ListRow` or `Table` by width | `Table` (sortable, compact density allowed) |
| Overlays | `Sheet` (swipe to close) | `Dialog` | `Dialog`, `Menu`, `Popover`, `CommandPalette` (Ctrl/⌘ K) |
| Gutter | 16px | 24px | 32px, content max 76rem |

## Dials (design-taste-frontend)

| Surface | Variance | Motion | Density | Why |
|---|---|---|---|---|
| Mobile host | 6 | **4** (brief: 5) | 4 | Feed-like rhythm and full-bleed invitation posters earn variance. Motion drops one step: older hosts and mid-range phones; motion is reserved for sheets, tab changes and the two delight moments (link sent, RSVP received). |
| Desktop host | 5 | 3 | 7 | Dashboard calm. Tables and side panels carry the density; motion only confirms state. |
| Guest page | — | — | — | Owned by each preset. Not dialled here. |

## Principles

1. **The guest's answer is the product.** Every host screen should be able to answer "who is coming?" within one glance.
2. **Show the invitation, not a picture of a website.** Thumbnails are static posters with legible names, never live iframes.
3. **One primary action per screen, within thumb reach on phones.**
4. **Status is a word first, a colour second.**
5. **Say it like a family would.** "Send the Silva family their link", not "Share party URL".

## Voice and tone

Warm, plain and specific. Second person to the host ("your guests"), names wherever we know them, sentence case, no exclamation marks except on the two celebration moments. Errors say what happened and what to do next. Never apologise vaguely, never blame the guest.

| Situation | Say | Not |
|---|---|---|
| Empty guest list | "No guests yet. Add the first family and we'll make their private link." | "Nothing here" |
| Link copied | "Link copied. Paste it into WhatsApp for the Silva family." | "Copied to clipboard!" |
| Network error on save | "Couldn't save. Check your connection; we'll keep your changes here and try again." | "Error 500" |
| RSVP received (host) | "Aunty Nirmala is coming." | "New response" |
| Destructive confirm | "Turn off the Silva family's link? They won't be able to open the invitation." | "Are you sure?" |

## Do

- Use only tokens from `globals.css` and primitives from `@invite-me/ui/components`. Missing something? Add it to the system first.
- Separate with borders. Shadows exist only on overlays (`shadow-overlay`) and sheets (`shadow-sheet`).
- Follow the radius scale: `sm` badges/kbd, `md` controls and rows, `lg` cards/tables/menus, `xl` dialogs/sheets, `full` only for round things.
- Pair every status with an icon and a word. Use one unit per meter (guests, i.e. seats).
- Give every tap target ≥ 44px. Enlarge hit areas with a pseudo-element when the visual must stay small.
- Use `font-ceremony` only for the couple's names and invitation titles. UI is always `font-sans`.
- Use `lucide-react` icons at stroke 1.75 (2.25 for the active tab icon).
- Test Sinhala strings at every breakpoint; `:lang(si)` raises line height automatically.

## Don't

- No hex, `rgb()`, default Tailwind palette, `bg-white`, or arbitrary colour values in components.
- No glass, backdrop blur, gradient washes, glow, or decorative blur blobs. The only gradient is the skeleton shimmer.
- No tracked-uppercase eyebrows above headings, no section numbers, no side-stripe accent borders.
- No identical three-card feature rows, no big-number hero metrics, no nested cards.
- No placeholder-only labels, hover-only controls, or colour-only status.
- No modal where a sheet or inline edit will do. No gated wizards: the editor is a non-gated `Steps` rail.
- Don't restyle preset artwork or put InviteMe branding on guest pages beyond the footer line.
- No Inter, DM Sans, Bodoni Moda or Source Serif in the host app.

## Motion

| Token | Value | Use |
|---|---|---|
| `--duration-fast` | 120ms | Hover, press, colour changes |
| `--duration-base` | 200ms | Menus, popovers, tab indicator |
| `--duration-slow` | 280ms | Dialog, toast |
| `--duration-sheet` | 420ms, `ease-sheet` | Bottom sheets (follows the finger while swiping) |

Delight is allowed twice: the moonstone rings drawing in once when a link is sent, and once on the guest's RSVP confirmation. With `prefers-reduced-motion: reduce` every transition and animation becomes instant, and the shimmer stops.

## Dark mode

Hosts only, via the `.dark` class set by the host shell. Warm charcoal rather than tinted black; laterite and brass lighten to keep 4.5:1. Guest routes never receive the class.

## Figma

Not populated in this phase.
