---
name: Invite Me — "Joy" (v6)
description: Cream paper, deep-violet ink, loud flat colour blocks (tomato, lilac, sun, coral), heavy tight-tracked serif display, mono labels, outlined pill buttons, blob and crayon-sticker shapes. One centred nav pill, no sidebar.
source-of-truth: packages/ui/src/styles/globals.css
colors:
  background: "#FBF5EA"
  surface: "#FFFCF6"
  surface-raised: "#FFFFFF"
  sunken: "#F1E7D3"
  border: "#DDD0EA"
  border-strong: "#62508F"
  text: "#26104F"
  text-muted: "#55467A"
  primary: "#3B1D8A"
  primary-soft: "#E7DAFB"
  ceremony: "#F26B3A"
  tomato: "#D63A0A"
  lilac: "#C9A6F7"
  sun: "#F4F26B"
  coral: "#F58A5B"
  sky: "#8CCBF5"
  success: "#1B6B3A"
  warning: "#7A5A00"
  danger: "#B42318"
typography:
  sans: "Noto Sans + Noto Sans Sinhala (Tamil in stack)"
  display: "Gloock, tracking -0.03em — headlines, page titles, couple names"
  label: "DM Mono, uppercase — buttons, nav, small labels"
rounded: { sm: "8px", md: "12px", lg: "20px", xl: "28px", full: "buttons, nav, chips" }
elevation: { overlay: "menus, popovers, toasts, dialogs", sheet: "bottom sheets" }
motion: { fast: "100ms", base: "160ms", slow: "280ms", sheet: "320ms", ease-out: "cubic-bezier(0.2,0.7,0.2,1)" }
---

# Invite Me design system — "Lime-washed verandah"

Tokens live in one file: `packages/ui/src/styles/globals.css`. Primitives live in one library: `packages/ui/src/components`. App-specific blocks live in `apps/web/src/components`. The living style guide is `/design-system`. Component states: `docs/design-system/components.md`. Accessibility rules: `docs/design-system/accessibility.md`.

## Direction

**Joy.** Cream paper, deep-violet ink, and flat colour fields: tomato, lilac, sun yellow, coral. Headlines are a heavy high-contrast serif (Gloock) tracked tight; small labels and every button are DM Mono capitals; buttons are outlined pills, often paired with a round arrow button that fills together on hover. Shapes are flat blobs and clouds, plus Trazo crayon stickers; avatars come from Winkfold. Cards stand on a hard violet or lilac shelf on marketing pages only.

**Navigation is one centred pill** (`NavBar`: brand, destinations, one primary action) on every size. Below 768px the same destinations become a floating dark bottom tab bar (`BottomNav`: Home, Invites, round Create, Profile). There is no sidebar or rail.

Invitation previews are the artwork alone: no dark table, no outline, no forced rounding. Each preset draws its own edges.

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
- Use `font-ceremony` (Cormorant Garamond) only for couple names, invitation titles and landing display. All other UI is `font-sans`.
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

Hosts only, via the `.dark` class set by the host shell. Ink-blue board rather than tinted black; blue and violet lighten to keep 4.5:1; the shell goes deeper than the page. Guest routes never receive the class.

## Figma

Not populated in this phase.
