---
name: Invite Me, "The sheaf" (v8)
description: Betel ink on pale chunam, young-leaf and betel colour fields, one areca-red action per screen. Condensed heavy headlines, ruled lists, and a betel leaf for every seat.
source-of-truth: packages/ui/src/styles/globals.css
colors:
  background: "#F4F8E9"
  text: "#12392A"
  young: "#CFE08A"
  betel: "#12392A"
  areca: "#B92D1D"
  turmeric: "#E3A21A"
  leaf: "#2E7D3A"
  leaf-dry: "#8C7D5B"
typography:
  display: "Anek Latin 800, width 78%"
  reading: "Manrope 400-800"
rounded: { sm: "4px", md: "6px (buttons, inputs)", lg: "10px (menus)", xl: "14px (dialogs)", full: "nav pill, avatars, switches" }
---

# Invite Me design system: "The sheaf"

## Idea

In Sri Lanka, close family are traditionally invited to a wedding with a sheaf of betel leaves. Invite Me does the same job by link, so **one leaf is one seat**, and the sheaf fills as families answer.

## The leaf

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

## Colour

- **Areca** is the screen's one main action. On the landing page it is also the field behind the print section.
- **Leaf green** means yes. The focus ring is its only other use.
- **Young leaf** and **betel** are full-bleed fields and keep their colour in dark mode.
- Status is never colour alone.

## Type

Headlines use `font-ceremony` with a leading of 0.84 to 0.95. Put the `leading-*` class after the `text-*` size, or `cn()` drops it. Everything else is Manrope. No all-caps labels.

## Layout

- Lists and sections sit on rules: 3px ink above a section, hairlines between rows. No cards around list items.
- Wide screens split 7 to 5 and align left. From 1536px every `rem` grows with the window, so a large monitor shows the same page larger, not wider gaps.
- The gallery and the landing carousel stand cards on a colour from the design itself (`fieldFor` in `presets/thumbs.ts`).
- Invitation posters are never cropped, rounded or outlined.
- The app itself is flat; the invitation is the one object with depth. Every poster and preview uses `.paper`: a visible cut edge, light from the top left, a shadow in three parts. `paper-sm` and `paper-md` lower it for small cards. Hovering picks the card up. Never add another shadow to it.

## People

- Guests in lists keep their age figures, which say who they are.
- Groups of people and the host use Winkfold doodles through `PersonAvatar` and `PeopleGroup`, limited to the happy faces.

## Motion

| Moment | What moves |
|---|---|
| Landing | The word rises, the sheaf opens, leans to the pointer and folds on scroll |
| A reply changes | Its leaves pop and the count runs |
| Page change | The poster and the active tab glide to their new place |
| Cards and papers | Dealt or spread once when reached |
| Design carousel | A hand of cards that turns every few seconds; it stops under the pointer, on focus or with its pause button |

With reduced motion on, these moments are instant or left out.

## Guest invitations

Each preset owns its page. Guest sheets use some shared components, so `apps/web/src/presets/stage.css` pins the tokens they inherit. When you change a host token they use, check that an invitation still looks the same.

## Voice

Plain, warm and specific. Second person to the host, names wherever we know them, sentence case. Errors say what happened and what to do. No invented numbers.
