# Presets

A preset is one guest design: its artwork, its look options, and its thumbnail for the host's design
picker. The host chooses a preset for each card. Guests see that design on their own page.

## What a preset provides

Every preset is one folder in `apps/web/src/presets/<id>/`, with these files:

| File | Exports | Purpose |
|---|---|---|
| `config.ts` | `PRESET_NAME`, `LOOK_OPTIONS`, `resolveLook` | The name shown to hosts, and the choices the host can make (for example colour or time of day) |
| `art.tsx` | `<Name>GuestPage` of type `ComponentType<GuestPageProps>` | The guest page: artwork, text and the RSVP controls |
| `thumb.tsx` | `<Name>Thumb` of type `ComponentType<ThumbArtProps>` | Static poster art for the design picker |
| `*.css` | (none) | Styles for the artwork. Import them from `art.tsx`. |

The `PRESETS` array in `packages/api/src/invites/card.ts` lists every preset. A design is for weddings unless it is also in `BIRTHDAY_PRESETS`, never for both.

Shared pieces you can reuse:

- `presets/types.ts`: `GuestPageProps` (the card, the party, the reply state and the `lite` and `print` flags) and `Preset`.
- `presets/stage.tsx` and `stage.css`: the stage that holds a guest page, including the floating action bar.
- `presets/scene.tsx` and `scene.css`: `SceneCard` and `SceneThumb`, the frame of the painted designs (`ran-poruwa`, `nelum`, `mayura-raathri`) and of `mal-uyana`, `sandakada` and `dumbara`. Words above, a scene of moving picture layers below; a design supplies the layers, colours and fonts.
- `presets/fit.ts`: `useFit`, which keeps the card on one screen.
- `presets/thumb-text.ts`: `thumbText`, which sizes names in thumbnails.
- `presets/look.ts`: `LookOption` and `resolveLook`, which fill defaults and drop unknown values.
- `presets/invited.tsx`, `time-range.tsx`, `calendar.ts`, `venue-map.tsx`: the invited line, times, calendar download and map.

## Where a preset is registered

The compiler finds most missing steps for you. Three places must agree:

1. **`packages/api/src/invites/card.ts`**: the `PRESETS` array. The card schema, the API and the
   `PresetId` type all come from it.
2. **`apps/web/src/presets/index.ts`**: the `PRESETS` record, typed `Record<PresetId, Preset>`. It needs the name,
   a one-line `blurb`, the look options and the `GuestPage`.
3. **`apps/web/src/presets/thumbs.ts`**: the `THUMBS` record, typed `Record<PresetId, ...>`. It needs the thumbnail.

The API lists every preset for the template picker (`invitations.templates`) and validates the preset on save
(`z.enum(PRESETS)`), so no other API change is needed.

## Adding a preset

1. Pick an id in kebab case, for example `my-design`. Add it to `PRESETS` in `packages/api/src/invites/card.ts`.
2. Create `apps/web/src/presets/my-design/` with `config.ts`, `art.tsx`, `thumb.tsx` and your CSS.
   Copy `sandakada/` or `sanni-tiles/` as a starting point, and rename the exports.
3. Register the preset in `presets/index.ts` and `presets/thumbs.ts`.
4. Run `bun run check-types`. Missing records show up as type errors.
5. Preview it at `/preview/my-design` (the window size of the design) and `/prototype/my-design`.
   Use `?lite=1` for the light version. Check the print output at `/print-sheet`.
6. Check the fit rules below at a phone width (390 px) and a laptop width.

## Languages

Guest pages are in English or Sinhala. Every fixed word, including screen reader labels, lives in `presets/copy.tsx`; a key missing in either language is a type error. Read it with `useCopy()`, wrap dates and times with `datePartsFor` and `formatTimeFor`, and take the host lines from `hostsFor`. Mark typed text with `lang={langOf(text)}` and size names with `nameUnits`. Sinhala faces and line heights are in `presets/sinhala.css`: put `var(--si)` in a font list for the design's Sinhala reading face; never letter-space or uppercase Sinhala.

## Leaving reminder

A guest who has not answered is asked once per visit when they press back, move the pointer up to the tabs, or return after switching away (`presets/leave-reminder.ts`). Browsers give no way to catch a tab or an in-app browser being closed.

## Look options

Use look options for choices that do not change the wording: a colour set, a time of day, a music switch.

```ts
export const LOOK_OPTIONS = [
  {
    key: "palette",
    label: "Colours",
    hint: "Optional help text for the host.",
    default: "crimson",
    choices: [
      { value: "crimson", label: "Red on oatmeal" },
      { value: "coral", label: "Coral, sage and navy" },
    ],
  },
] as const satisfies readonly LookOption[];
```

The host's choices are stored in `card.look` as key and value pairs. `resolveLook` fills in defaults and drops
unknown values, so an old or hand-edited card still renders. Always read the look through `resolveLook`.

## Rules for a guest page

- **One screen.** Each orientation (portrait centred, landscape split left and right) must fit without scrolling
  at normal sizes. `useFit` hides optional lines first, then scales the card down to 50%. If the content still does
  not fit, the stage scrolls.
- **Fill a computer screen.** From a 5:4 window up, the design's own wide layout runs edge to edge. Never a phone-shaped card on an empty backdrop.
- **Its own buttons.** Cut the three floating buttons from the design's material with `::before` (shape) and `::after` (inner line), and set the lettering. `--st-round` gives the reply sheet the same corners.
- **Units under the fit.** Firefox does not scale `cqw` and `cqh` inside zoomed text. There, use `var(--cqw)`, `var(--cqh)` or a length registered in `stage.css`.
- **Text floors.** Body text is at least 16 px, secondary text 14 px, and nothing goes below 12 px. The scale does
  not override these floors.
- **Respect `lite`.** The lite version (`?lite=1`, used for small previews) skips the map, music and motion. It must still show the card.
- **Respect `print`.** Printed copy has no buttons. When no guest is chosen, show the blank "Invited" line.
- **Music is opt-in.** Never start audio on its own.
- **Keep the RSVP reachable.** The yes, maybe and no buttons must stay visible and have touch targets of at least 44 px.
- **Accessibility.** Meet the contrast and target rules in [design-system/accessibility.md](design-system/accessibility.md).
  Use the tokens from `packages/ui` for shared colours. Artwork can use its own palette, and it must still pass contrast for text.

## Artwork credits

Record every outside source in `CREDITS.md` in the preset folder: link, author and licence. If the licence asks for
attribution (for example CC BY), also add the author to `presets/art-credit.tsx`, which names them on the design page
and in the guest's info sheet.

## Testing a preset

- The style guide at `/design-system` shows the shared components. It does not show presets.
- The tests in `packages/api` cover the card logic, not the artwork. There are no automated visual tests for presets,
  so check them by hand at phone and desktop sizes, in portrait and landscape, and in print.
