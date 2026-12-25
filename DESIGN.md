---
name: Invite Me, "Paper and betel" (v9)
description: White paper on a pale chunam table, lit from the top left. Keys that press in, envelopes that open, and a betel leaf for every seat. Everything else is quiet.
source-of-truth: packages/ui/src/styles/globals.css
colors:
  background: "#EEF1E6"
  surface: "#FCFDF9"
  text: "#17362A"
  young: "#DBE7B4"
  betel: "#12392A"
  areca: "#B92D1D"
  turmeric: "#E3A21A"
  leaf: "#2E7D3A"
  leaf-dry: "#8C7D5B"
typography:
  display: "Anek Latin 650, width 96%"
  reading: "Manrope 400-800"
rounded: { sm: "8px", md: "12px (keys, inputs)", lg: "16px (menus)", xl: "24px (sheets of paper, panels)", full: "nav, avatars, switches" }
---

# Invite Me design system: "Paper and betel"

## Idea

The invitation is the star, so the app around it is a clean table. Only things people touch look real: the card, its envelope, the keys and the leaves.

## The leaf

In Sri Lanka, close family are traditionally invited to a wedding with a sheaf of betel leaves, so **one leaf is one seat**. In the guest list the sprig is the family's answer and the button that changes it; in the add bar, tapping a leaf sets the seats.

The artwork is `paan` from [IconOven](https://iconoven.com/icons) (MIT). Do not redraw it. It lives in `apps/web/src/components/betel.tsx`.

| Answer | Leaf |
|---|---|
| Coming | Whole and green |
| Maybe | Half filled, in turmeric |
| Can't come | Dried, with a small cross |
| No reply | Dotted outline |

- Shape and colour both change, and a word always sits beside the leaf.
- `Leaf` is one answer, `Sprig` one family, `Sheaf` the whole list. Above 100 seats the sheaf shows one leaf per family.
- `ReplyCount` is the only reply count in the app. If a family comes with fewer people than invited, the empty seats count as "can't come".

## Light and material

One light, up and to the left. Never add a shadow of your own; use these.

| Material | Class | For |
|---|---|---|
| Card | `.paper` | Invitations only. Never cropped, rounded or outlined. |
| Sheet of paper | `rounded-xl bg-surface shadow-rest` | A group of content. Never one inside another. One per topic: side notes sit on the table as plain ruled lines. |
| Key | `.key` with `key-areca`, `key-ink`, `key-young`, `key-paper` | Buttons (use `Button`). A press moves it down onto the page. |
| Well | `.well` | Inputs and tracks, pressed into the page. |
| Envelope | `Envelope`, `EnvelopeScene` | Sending, previewing and receiving. Lined in the design's own colour. |

## Colour

- **Areca** is the screen's one main action, and the wax seal.
- **Young leaf** is a friendly second action, such as Send.
- **Leaf green** means yes. The focus ring is its only other use.
- Status is never colour alone.

## Type

Headings use `font-ceremony` at the fixed sizes `text-title` to `text-display-lg`; only public pages go larger. Everything else is Manrope. No all-caps labels.

## Options

- `Dialog`, `Menu`, `Select`, `Checkbox`, `Switch` and `NumberField` are [beUI](https://beui.dev) components from `packages/ui/src/beui`, wearing our tokens. Add another the same way: copy the source, use the token names in `globals.css`, and reach it through `components/`.
- `Dialog` is a bottom sheet on phones and a side panel on wide screens; `sm` and `xl` stand in the middle there. A mouse never drags it.
- A long form asks for what it needs and folds the rest into `BouncyAccordion` rows that show their value. See `add-guest-dialog.tsx`.
- `LiveSheet` leaves the page above it in view. The card editor uses it so the card never disappears.
- Groups of options live in `components/card-groups.tsx`. Show the plain label and its value now; open the controls on a tap.
- Undo before asking. Ask first only for what cannot be put back.

## People

- Guests in lists keep their age figures, which say who they are.
- Groups of people and the host use Winkfold doodles through `PersonAvatar` and `PeopleGroup`, limited to the happy faces.

## Motion

| Moment | What moves |
|---|---|
| Envelope | The flap lifts, the card rises, and the page takes over |
| Keys | Down 2px on a press |
| A reply changes | Its leaves pop and the count runs |
| Page change | The poster and the active tab glide to their new place |
| Cards and papers | Dealt or spread once when reached |
| Design carousel | A hand of cards that turns every few seconds; it stops under the pointer, on focus or with its pause button |

With reduced motion on, these moments are instant or left out.

## Guest invitations

Each preset owns its page. Guest sheets use some shared components, so `apps/web/src/presets/stage.css` pins the tokens they inherit. When you change a host token they use, check that an invitation still looks the same.

## Voice

Plain, warm and specific. Second person to the host, names wherever we know them, sentence case. Errors say what happened and what to do. No invented numbers.
