---
name: Invite Me, "Paper and betel" (v9)
description: White paper on a pale chunam table, lit from the top left. Keys that press in, covers that open, and a betel leaf for every seat. Everything else is quiet.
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

Leaves are one drawing after a real betel leaf with its seven ribs, in four states (`apps/web/public/betel`; `leaf.svg` is the drawing). `Sheaf` in `apps/web/src/components/betel.tsx` lays them in a bulath heppuwa (`heppuwa.tsx`), each covering half of the next. Never a photograph, and never flat clip art. The logo is the letters "im", not a leaf; it and the patterns are in `brand/`. Only the leaves in the tag game use the `paan` line drawing from [IconOven](https://iconoven.com/icons) (MIT).

| Answer | Leaf |
|---|---|
| Coming | Whole and green |
| Maybe | Turning yellow |
| Can't come | Dried, with a small cross |
| No reply | A pale paper leaf |

- Shape and colour both change, and a word always sits beside the leaf.
- `Leaf` is one answer, `Sprig` one family, `Sheaf` the whole list. Above 100 seats the sheaf shows one leaf per family.
- Leaves obey weight. They lie flat in the dish, stems to the middle and tips over the rim, each ring resting on the one below (`lay` in `betel.tsx`). None stand up by themselves.
- A guest's QR code (`components/qr-bloom`) takes its colours from their design and starts as a vase of flowers. Its squares are always darkened to 9:1 on near-white, its corners and margin stay clear, and reduced motion goes straight to the code. The flowers are Ann Nguyen's Bloom QR; keep the link to it under the code.
- `ReplyCount` is the only reply count in the app. If a family comes with fewer people than invited, the empty seats count as "can't come".

## Light and material

One light, up and to the left. Never add a shadow of your own; use these.

| Material | Class | For |
|---|---|---|
| Card | `.paper` | Invitations only. Never cropped, rounded or outlined. |
| Sheet of paper | `rounded-xl bg-surface shadow-rest` | A group of content. Never one inside another. One per topic: side notes sit on the table as plain ruled lines. |
| Key | `.key` with `key-areca`, `key-ink`, `key-young`, `key-paper` | Buttons (use `Button`). A press moves it down onto the page. |
| Well | `.well` | Inputs and tracks, pressed into the page. |
| Cover | `GuestCover` | How a guest's invitation arrives: doors, book, lift, envelope or none. Each design has its own default, never the envelope. |
| Seating lists | `SeatingPlan` | Where guests get a table: every guest with their table, those without one first, and tables with who is at them. A table is drawn, and each family has a colour that its chairs and the number by its name share. A press on a family opens the tables, a press on a table opens the families. The floor plan is for where tables stand. |
| Dinner table | `FloorDrawing`, `TablePicture` | The hall as an architect's plan in pencil: hatched walls, door swings, plan symbols for furniture, and measurements in feet, on graph paper in the editor. Colour is only for how full a table is: white when empty, young leaf with room left, grey when full, red pencil when it holds too many. One step of the grid is five feet. |
| Venue in 3D | `VenueEditor` in `components/venue` | Where buildings stand and how one walks between them. Plain solid shapes in the `--model-*` tokens: paper walls and no roofs, so what is inside can be seen; red pencil only for what is chosen. Walls and new things are drawn on the plan, never here. It is fetched only when opened. |

## Colour

- **Areca** is the screen's one main action, and the wax seal.
- **Young leaf** is a friendly second action, such as Send.
- **Leaf green** means yes. The focus ring is its only other use.
- Status is never colour alone.

## Type

Headings use `font-ceremony` at the fixed sizes `text-title` to `text-display-lg`; only public pages go larger. Everything else is Manrope. No all-caps labels.

## Colour from the card

- `.flood` runs a colour from the invitation's own design across the window. Set `--field` with `fieldFor`; the ink on it turns light or dark by itself. The next sheet lies over its edge (`LAID_OVER`).
- Actions for one invitation sit in one `ActionBar`: an icon over a word, all the same width, one red key.
- Invitations stand on a stage you swipe (`invitation-stage.tsx`), never in a grid of boxes. A list below it finds one among many.
- A picture and its list answer each other: pointing at a family lifts its leaves, and the other way round.

## Home and an invitation's desk

- An invitation opens on its guests.
- Adding people is one window with one box: a name, or a whole list with a name on each line.
- Home shows the next wedding over the whole window, and nothing else.
- Every page of one invitation sits in `InvitationWorkspace`: its card, colour and tabs stay still while the page beside them changes. A new page gets a tab there and wraps itself in `WorkspacePage`. Only the card editor takes the whole window.
- Tabs carry live numbers. On a phone they run along the top and stick.
- A list that can grow past a screen or two uses `usePages` and `Pager` from `@invite-me/ui/components`. A search or filter goes back to page one.

## Loading

- A loading screen is built from the same classes as the page it stands for, so nothing moves when the page arrives. They all live in `components/skeletons.tsx`; change one together with its page.
- Words that never change are already there, and buttons wait dimmed. Only what has to be fetched is a bar: `Line` is exactly as tall as the text it stands for.
- An invitation on its way is a `BlankCard`, and replies are pale leaves that breathe.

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
| Cover | It opens the way the host chose, and the page takes over. Music waits for the guest to press it |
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

## Hall map editor

Arrangements only shows the hall. Changing it happens on `/invitations/$id/hall`, over the whole window: what can be added on the left, what is chosen (or the floor itself) on the right, and the paper running on under both. On a phone the panels come from the bottom. A room starts as a square. Pull a wall by its bar, or press the plus on it to build on there. Doors are only ever in a wall, and things never overlap: what is in the way steps aside. Everything saves by itself and can be undone.

A guest sees the same drawing from the table button on their card (`stage-table`, or `buttons.table` in a design that draws its own). It takes the design's `--st-*` colours, fills in only their table, and never carries the names of other tables.
