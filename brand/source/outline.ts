/**
 * Draws the mark and the lettering as plain outlines and writes them to `shapes.json`. Only needed when the logo or a
 * line of lettering changes; `build.ts` makes every file in this folder from that JSON.
 *
 * It needs two tools the repo does not depend on. From the repo root:
 *   bun add --cwd "$TMP/brand-tools" paper fontkit
 *   BRAND_TOOLS="$TMP/brand-tools" bun brand/source/outline.ts
 */
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

/** The parts of paper and fontkit used here. Neither is installed in the repo, so their own types can't be read. */
type Point = object;
type Shape = {
  pathData: string;
  bounds: { left: number; right: number };
  subtract(other: Shape): Shape;
  intersect(other: Shape): Shape;
  unite(other?: Shape, options?: { insert: boolean }): Shape;
  scale(x: number, y: number, centre: Point): void;
  translate(by: Point): void;
  addChildren(children: Shape[]): void;
  removeChildren(): Shape[];
};
type Paper = { setup(size: object): void; Size: new (w: number, h: number) => object; Point: new (x: number, y: number) => Point; CompoundPath: new (d: string) => Shape };
type Font = {
  capHeight: number;
  unitsPerEm: number;
  getVariation(axes: Record<string, number>): Font;
  layout(text: string): { glyphs: { path: { toSVG(): string } }[]; positions: { xAdvance: number; xOffset: number }[] };
};

const tools = process.env.BRAND_TOOLS;
if (!tools) throw new Error("Set BRAND_TOOLS to a folder with paper and fontkit installed.");
const load = createRequire(join(resolve(tools), "package.json"));
const paper: Paper = load("paper/dist/paper-core.js");
const fontkit: { openSync(path: string): Font } = load("fontkit");
paper.setup(new paper.Size(100, 100));

/** A betel leaf: heart-shaped base with its notch at 0,0, drawn-out tip at 0,-102. */
const LEAF = "M0 0C6 11 20 17 33 14C49 10 57 -4 55 -21C52 -47 25 -66 9 -86C5 -91 2 -96 0 -102C-2 -96 -5 -91 -9 -86C-25 -66 -52 -47 -55 -21C-57 -4 -49 10 -33 14C-20 17 -6 11 0 0Z";
/** Its ribs, wide at the base and fine at the tip: the middle one, and one each side that bend back towards it. */
const MIDRIB = "M-3.4 4L-1.3 -80Q0 -84 1.3 -80L3.4 4Z";
const RIGHT_RIB = "M0 5C28 0 41 -23 32 -45C27 -56 19 -64 11 -71C17 -62 23 -54 26.5 -43C33 -25 23 -7 -1 -3Z";
const LEFT_RIB = "M0 5C-28 0 -41 -23 -32 -45C-27 -56 -19 -64 -11 -71C-17 -62 -23 -54 -26.5 -43C-33 -25 -23 -7 1 -3Z";

function ribbedLeaf(ribs: readonly string[]): Shape {
  return ribs.reduce<Shape>((leaf, rib) => leaf.subtract(new paper.CompoundPath(rib)), new paper.CompoundPath(LEAF));
}

/**
 * The mark: "im". The i is a guest, the m two arched doorways. Every upright is 17 wide and every opening 12, and the
 * round tops are half circles. No two parts overlap, so a tile can have them cut out.
 */
const MARK =
  "M8.5 4A10.5 10.5 0 0 1 8.5 25A10.5 10.5 0 0 1 8.5 4ZM0 94V40.5A8.5 8.5 0 0 1 17 40.5V94Z" +
  "M25 94V55A23 23 0 0 1 62.5 37.15A23 23 0 0 1 100 55V94H83V55A6 6 0 0 0 71 55V94H54V55A6 6 0 0 0 42 55V94Z";

/** The same letters cut out of a square with round corners, when filled with the even-odd rule. Its box is -34.33 -34.33 166.66 166.66. */
const TILE = "M5.67 -34.33H92.33A40 40 0 0 1 132.33 5.67V92.33A40 40 0 0 1 92.33 132.33H5.67A40 40 0 0 1 -34.33 92.33V5.67A40 40 0 0 1 5.67 -34.33Z";

/** The envelope's pocket, its V-shaped mouth, and the same mouth lifted by the gap that parts it from the leaf. */
const POCKET = "M8.6 52.6L43.2 74.4Q50 78.6 56.8 74.4L91.4 52.6Q94 51 94 54V82Q94 93 83 93H17Q6 93 6 82V54Q6 51 8.6 52.6Z";
const MOUTH = "M-20 28L43.2 67.4Q50 71.6 56.8 67.4L120 28V-40H-20Z";

/** A logo that was tried and not chosen: an open envelope whose flap is a betel leaf. */
function envelope(): string {
  const leaf = ribbedLeaf([MIDRIB, RIGHT_RIB, LEFT_RIB]);
  leaf.scale(0.76, 0.76, new paper.Point(0, 0));
  leaf.translate(new paper.Point(50, 79));
  return leaf.intersect(new paper.CompoundPath(MOUTH)).pathData + new paper.CompoundPath(POCKET).pathData;
}

const fonts = resolve(import.meta.dir, "../../packages/ui/node_modules/@fontsource-variable");
const face = (family: string, file: RegExp) => {
  const folder = join(fonts, family, "files");
  return fontkit.openSync(join(folder, readdirSync(folder).find((name) => file.test(name))!));
};
const anek = face("anek-latin", /latin-wdth-normal/);
const manrope = face("manrope", /latin-wght-normal/);

/** A line of text as one outline, with capitals 100 units tall, standing on y = 0. */
function letters(font: Font, text: string, axes: Record<string, number>, tracking = 0) {
  const cast = font.getVariation(axes);
  const scale = 100 / cast.capHeight;
  const run = cast.layout(text);
  const line = new paper.CompoundPath("");
  let x = 0;
  run.glyphs.forEach((glyph, i) => {
    const shape = new paper.CompoundPath(glyph.path.toSVG());
    shape.scale(scale, -scale, new paper.Point(0, 0));
    const { xAdvance, xOffset } = run.positions[i]!;
    shape.translate(new paper.Point((x + xOffset) * scale, 0));
    line.addChildren(shape.removeChildren());
    x += xAdvance + tracking * cast.unitsPerEm;
  });
  // Overlapping strokes of a variable font become one shape.
  const flat = line.unite(undefined, { insert: false });
  const { left, right } = flat.bounds;
  flat.translate(new paper.Point(-left, 0));
  return { d: tidy(flat.pathData), width: Math.round((right - left) * 100) / 100 };
}

const tidy = (d: string) => d.replace(/-?\d*\.\d+/g, (n) => String(Math.round(Number(n) * 100) / 100));
const display = { wght: 650, wdth: 96 };

const shapes = {
  mark: MARK,
  tile: TILE + MARK,
  leaf: LEAF,
  leafRibbed: tidy(ribbedLeaf([MIDRIB, RIGHT_RIB, LEFT_RIB]).pathData),
  name: letters(anek, "Invite Me", display, -0.01),
  leafSeat: letters(anek, "One leaf, one seat.", display, -0.01),
  perFamily: [letters(anek, "Invitations,", display, -0.01), letters(anek, "one link per family.", display, -0.01)],
  envelope: tidy(envelope()),
  occasion: letters(manrope, "Weddings and birthdays in Sri Lanka", { wght: 600 }),
};
await Bun.write(join(import.meta.dir, "shapes.json"), `${JSON.stringify(shapes, null, 2)}\n`);
console.log("shapes.json");
