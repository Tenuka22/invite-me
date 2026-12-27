# Invite Me brand

The logo is the letters "im". The i is a guest, and the m is two arched doorways. The patterns are betel leaves: in
Sri Lanka, close family are invited to a wedding with a sheaf of them.

Open [index.html](index.html) in a browser to see every file at once.

## Which file

| You need | Use |
|---|---|
| The logo, almost anywhere | `logo/horizontal/` |
| The logo in a square or narrow space | `logo/stacked/` |
| Only the symbol | `logo/tile/` |
| The letters without a tile, as a stamp or a watermark | `logo/mark/` |
| Only the name | `logo/wordmark/` |
| Browser and app icons | `icons/` |
| A repeating background | `patterns/` |
| A link preview, a GitHub card, a profile picture | `visuals/` |

Each logo comes in four inks. SVG is the one to use where it is accepted; the PNGs have a clear background.

| Ink | On |
|---|---|
| `betel` | Paper, chunam, young leaf and other pale grounds |
| `paper` | Betel, other dark colours, photographs |
| `black`, `white` | One-colour printing, stamps, engraving |

## Patterns

| Pattern | What it is | Good for |
|---|---|---|
| `sheaf` | Betel stacked for giving | Large areas, behind nothing small |
| `lattice` | The diamond weave of a Dumbara mat, a leaf in each | Linings, borders, packaging |
| `heppuwa` | Leaves round the rim of a betel dish | Covers, posters |
| `pairs` | Two families side by side | Bands and ribbons |

`<name>-light` and `<name>-dark` are single tiles that repeat without a seam. `-sample` shows one filling an area.
Never put text straight on a pattern; give it a plain field beside or over it.

## Rules

- **Space:** keep a quarter of the tile's height clear on every side.
- **Smallest size:** the horizontal logo 96 px wide, the tile or letters 16 px. In print, 25 mm and 5 mm.
- **Colour:** one ink for the whole logo. Only the large letters in `visuals/` have two.
- **Don't** stretch, turn or outline it, add a shadow, retype the name in another font, or put the bare letters right beside
  the name: that reads as "imInvite Me". Use the tile there.
- A betel leaf is never the logo. In the app it shows a reply; here it belongs to the patterns and pictures.

## Colours and type

These are the app's own, from `packages/ui/src/styles/globals.css`. See [DESIGN.md](../DESIGN.md).

| Name | Hex |
|---|---|
| Betel | `#12392a` |
| Leaf edge | `#cfe08a` |
| Young leaf | `#dbe7b4` |
| Leaf | `#2e7d3a` |
| Paper | `#fcfdf9` |
| Chunam | `#eef1e6` |

The name is set in Anek Latin, weight 650, width 96%. In every file here the letters are outlines, so no font is needed.

## Folders

```
brand/
  index.html   every file on one page
  logo/        horizontal, stacked, tile, mark, wordmark
  icons/       favicon, app icons, touch icon
  patterns/    sheaf, lattice, heppuwa, pairs
  visuals/     share banner, GitHub card, avatar, three pictures
  concepts/    logos that were tried and not chosen
  source/      the outlines, and the scripts that make everything above
```

## Changing something

Don't edit the exported files. Change `source/`, then run this from the root of the repository:

```sh
bun brand/source/build.ts
```

It makes every file again and copies the icons to `apps/web/public`. It needs Chrome or Edge. The shape of the mark and
the lettering are drawn in `source/outline.ts`, which says at the top what it needs. The app reads the mark from
`source/shapes.json`; share images pick it up with `bun run seo-assets`.

## Licence

The files are part of this repository, under [AGPL-3.0-or-later](../LICENSE). Anek Latin and Manrope are under the
SIL Open Font License.
