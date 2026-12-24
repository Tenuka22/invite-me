---
name: Invite Me — "Reply bars" (v7)
description: White paper, ink-grey Manrope, two flat signals (sky blue, leaf green), soft grey reply bars that rise as families answer, black pill actions, a centred dark pill nav, big rounded colour panels. Every guest party carries a box number.
source-of-truth: design/tokens.css (design), to be ported to packages/ui/src/styles/globals.css
colors:
  paper: "#FFFFFF"
  mist: "#F4F6F8"
  mist-2: "#ECEFF3"
  line: "#E4E7EC"
  line-strong: "#C9CED6"
  ink: "#1F232A"
  ink-2: "#565D69"
  ink-3: "#687080"
  sky: "#5B95F9"
  sky-ink: "#1F5FD6"
  sky-deep: "#3F7FF0"
  sky-soft: "#E7F0FE"
  leaf: "#10A56A"
  leaf-ink: "#0B7A4E"
  leaf-deep: "#0B8F5B"
  leaf-soft: "#E2F5EC"
  bar: "#D9DCE1"
  maybe: "#F0B23E"
  maybe-ink: "#8A5A00"
  maybe-soft: "#FDF3DD"
  danger: "#D6453D"
  danger-ink: "#B3261E"
  danger-soft: "#FDE8E6"
typography:
  ui: "Manrope 400–800 (+ Noto Sans Sinhala in the stack) — everything, headlines included"
  mark: "Archivo 900, width 125, uppercase — the wordmark and box numbers only"
rounded: { chip: "999px (buttons, chips, nav)", control: "14px", card: "24px", panel: "32px", bar: "22px top corners" }
elevation: { lift-1: "floating notes, hovered buttons", lift-2: "dialogs, sheets, menus, toasts, tab bar" }
motion: { fast: "120ms", base: "200ms", slow: "420ms", rise: "900ms", ease: "cubic-bezier(0.2,0.8,0.2,1)", ease-sheet: "cubic-bezier(0.32,0.72,0,1)" }
---

# Invite Me design system — "Reply bars"

The design lives as static HTML in `design/` (open `design/index.html`): `tokens.css` (every value), `ui.css` (every shared component), `ui.js` (icons and prototype interactions), `foundations.html`, `components.html` (every component in every state), `screens.html` (all twelve screens at 1440, 820 and 390) and `screens/*.html` (one responsive page per screen, linked as a click-through prototype). `design/CONTRACT.md` is the build contract for new screens. The app still ships "Joy" from `packages/ui/src/styles/globals.css` until these tokens are ported; port tokens first, then primitives, then screens, and keep names 1:1 (`--sky`, `--r-card`, `.status.coming`).

## Direction

**Replies are the product.** The page is white paper with ink-grey Manrope set large and tight (−0.035em at hero size). Two flat signals do all the colour work: **sky** for opened and informational, **leaf** for yes. Soft grey **reply bars** with rounded tops are the signature: the landing hero stands each preset's poster on a bar showing how many families replied, and every host chart is the same bar language. Actions are **black pills**; navigation is **one centred dark pill**. Big rounded **colour panels** (sky, leaf with a light top-left glow, mist, soft leaf) carry dark ink text. Small **floating notes** (a box number, "24 of 40 seats") hover over the charts.

**Every guest party has a box number** (`Box 4821`), set in the wide Archivo face. It is their private link, and it follows them everywhere: guest list, replies feed, print sheets.

Visual reference: the user's Dribbble shot (Karma fintech landing), adapted to weddings. Direction contract: `.impeccable/surfaces/design.md`.

## Modes

- **Landing = Persuade.** Full commitment: bar-chart hero, colour panels, giant wordmark footer.
- **Host app = Operate.** Answer "who is coming?" in one glance. The world shows up as type, the two signals, bars and box numbers; controls stay familiar.
- **Guest invitation = Experience, owned by the preset.** Preset artwork, fonts and palette stay untouched. No host chrome; only a "Made with Invite Me" footer line. The RSVP sheet is re-themed in the preset's own palette (see `design/screens/rsvp.html`).

## Layout per device (one IA, three shells)

| | Phone < 768 | Tablet 768–1023 | Desktop ≥ 1024 |
|---|---|---|---|
| Navigation | Dark floating tab bar (Home, Invites, leaf New, Profile); top bar keeps the wordmark and New | Centred dark pill nav | Centred dark pill nav |
| Primary action | Full-width pill docked above the tab bar | Page header, right | Page header, right |
| Guest list | `.guest` rows | `.guest` rows | `.table`, all families, compact Copy link + more menu |
| Overlays | Bottom sheet with grabber | Centred dialog | Centred dialog, menus |
| Gutter | 16px | 24px | 40px, content max 1280px |

## Principles

1. **The guest's answer is the product.** Every host screen answers "who is coming?" within one glance.
2. **Show the invitation, not a picture of a website.** Thumbnails are the presets' static posters, never live iframes, never cropped, rounded or outlined by host UI.
3. **One primary action per screen, within thumb reach on phones.**
4. **Status is a word, an icon and a colour, always all three.** Coming (check, leaf), Maybe (help, amber), Can't come (x, grey), Opened no reply (eye, sky), Not opened (mail), Not sent (send), Link turned off (link-off, danger).
5. **Say it like a family would.** "Send the Silva family their link", not "Share party URL".

## Voice and tone

Warm, plain and specific. Second person to the host ("your guests"), names wherever we know them, sentence case, no exclamation marks except the guest's RSVP thank-you. Errors say what happened and what to do next. Never apologise vaguely, never blame the guest. No invented claims (prices, users, ratings).

| Situation | Say | Not |
|---|---|---|
| Empty guest list | "No guests yet. Add the first family and we'll make their box number." | "Nothing here" |
| Link copied | "Link copied. Paste it into WhatsApp for the Silva family." | "Copied to clipboard!" |
| Network error on save | "Couldn't save. Check your connection; we'll keep your changes here and try again." | "Error 500" |
| RSVP received (host) | "Aunty Nirmala is coming." | "New response" |
| Destructive confirm | "Turn off the Silva family's link? They won't be able to open the invitation." | "Are you sure?" |

## Do

- Use only tokens from `tokens.css` and components from `ui.css`. Missing something? Add it to the system first.
- Put dark ink on sky and leaf panels and bars (white on sky is 3:1 and fails body text). White text sits only on ink.
- Use `--sky-deep` as text only at display sizes (3.8:1); body links and small sky text use `--sky-ink`.
- Follow the radius scale: chip for pills, control 14 for inputs and rows, card 24, panel 32, bar 22 top corners.
- Give every tap target ≥ 44px; every input a visible label.
- Use lucide icons at stroke 1.75 via `ui.js`.
- Test Sinhala at every breakpoint; `:lang(si)` raises line height.

## Don't

- No eyebrow or kicker labels above headings, no section numbers, no gradient text, no glass cards, no side-stripe borders, no hard offset shadows, no nested cards, no emoji as icons.
- No colour-only status, no placeholder-only labels, no hover-only controls.
- No modal where a sheet or inline edit will do. No gated wizards: the editor is a non-gated step rail.
- Don't restyle preset artwork or put Invite Me branding on guest pages beyond the footer line.
- The only gradients: the leaf panel's light glow and the skeleton shimmer.

## Motion

| Token | Value | Use |
|---|---|---|
| `--d-fast` | 120ms | Hover, press, colour changes |
| `--d-base` | 200ms | Menus, tabs, switches |
| `--d-slow` | 420ms | Dialogs, toasts |
| `--d-rise` | 900ms, `--ease` | The reply bars rising once on load |

Delight is allowed twice: the bars rising once when a screen opens, and the gold rings drawing once on the guest's RSVP confirmation. With `prefers-reduced-motion: reduce` everything is instant and the shimmer stops.

## Dark mode

Hosts only, via `.dark` (values in `tokens.css`): graphite paper, signals keep their hue, their `-ink` variants lighten to keep 4.5:1. Guest routes never receive the class.
