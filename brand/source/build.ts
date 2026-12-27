/**
 * Makes every file in `brand/` from the outlines in `shapes.json`, and copies the icons the web app serves.
 *   bun brand/source/build.ts
 * Needs Chrome or Edge for the PNGs. Set CHROME_PATH if it isn't found.
 */
import { copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import shapes from "./shapes.json";

const BRAND = resolve(import.meta.dir, "..");
const PUBLIC = resolve(BRAND, "../apps/web/public");

/** The app's own colours, from `packages/ui/src/styles/globals.css`. */
const BETEL = "#12392a";
const YOUNG = "#dbe7b4";
const EDGE = "#cfe08a";
const LEAF = "#2e7d3a";
const TURMERIC = "#e3a21a";
const PAPER = "#fcfdf9";
const CHUNAM = "#eef1e6";
/** Betel one step lighter, the app's dark `--primary-soft`. */
const BETEL_SOFT = "#1f5240";

const chrome = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((path) => path && existsSync(path));
if (!chrome) throw new Error("No Chrome or Edge found. Set CHROME_PATH.");
const work = mkdtempSync(join(tmpdir(), "invite-me-brand-"));

const svg = (box: string, body: string, title: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img"><title>${title}</title>${body}</svg>\n`;
const path = (d: string, fill: string, transform = "") => `<path${transform && ` transform="${transform}"`} fill="${fill}" d="${d}"/>`;

type Picture = { source: string; file: string; width: number; height: number };
const pictures: Picture[] = [];
/** Asks for an SVG as a PNG `width` pixels wide. All of them are drawn at the end, a few at a time. */
function png(source: string, file: string, width: number, height: number) {
  pictures.push({ source, file, width, height });
}

/** Drawn at 600 or more and shrunk: a headless window can't be very small. */
async function draw({ source, file, width, height }: Picture, worker: number) {
  const zoom = Math.max(1, Math.ceil(600 / Math.min(width, height)));
  const page = join(work, `page-${worker}.html`);
  const shot = join(work, `shot-${worker}.png`);
  await Bun.write(page, `<!doctype html><style>*{margin:0}svg{display:block;width:${width * zoom}px;height:${height * zoom}px}</style>${source}`);
  rmSync(shot, { force: true });
  // A busy machine now and then gets no picture out of the browser; it is asked again.
  for (let tries = 0; tries < 3 && !existsSync(shot); tries++) {
    await Bun.spawn(
      [chrome!, "--headless=new", "--no-sandbox", "--hide-scrollbars", "--force-device-scale-factor=1", "--default-background-color=00000000", `--user-data-dir=${join(work, `profile-${worker}`)}`, `--window-size=${width * zoom},${height * zoom}`, `--screenshot=${shot}`, pathToFileURL(page).href],
      { stdout: "ignore", stderr: "ignore", timeout: 60_000 },
    ).exited;
  }
  if (!existsSync(shot)) throw new Error(`The browser drew nothing for ${file}`);
  await Bun.write(join(BRAND, file), await new Bun.Image(await Bun.file(shot).bytes()).resize(width, height).png().bytes());
}

async function both(name: string, source: string, width: number, height: number) {
  await Bun.write(join(BRAND, `${name}.svg`), source);
  png(source, `${name}.png`, width, height);
}

// ---------------------------------------------------------------- logo
/** The mark alone fills x -2 to 100 and y 4 to 94. */
const markAt = (cx: number, cy: number, height: number, fill: string) => path(shapes.mark, fill, `translate(${cx - (49 * height) / 90} ${cy - (49 * height) / 90}) scale(${height / 90})`);
/** A 100 x 100 tile with the letters cut out of it, so it is one colour on anything. */
const tile = (ink: string) => `<path transform="translate(20.6 20.6) scale(.6)" fill="${ink}" fill-rule="evenodd" d="${shapes.tile}"/>`;
/** The name stands on the same line as the letters in the tile. */
const NAME_SCALE = 0.6;
const NAME_X = 122;
const LOGO_WIDTH = NAME_X + shapes.name.width * NAME_SCALE;
const horizontal = (ink: string) => tile(ink) + path(shapes.name.d, ink, `translate(${NAME_X} 77) scale(${NAME_SCALE})`);
const STACK_WIDTH = shapes.name.width * 0.5;
const stacked = (ink: string) => `<g transform="translate(${STACK_WIDTH / 2 - 70} 0) scale(1.4)">${tile(ink)}</g>${path(shapes.name.d, ink, "translate(0 218) scale(.5)")}`;

const INKS = { betel: BETEL, paper: PAPER, black: "#000000", white: "#ffffff" };
for (const [ink, color] of Object.entries(INKS)) {
  await both(`logo/mark/mark-${ink}`, svg("0 0 100 100", markAt(50, 50, 88, color), "Invite Me"), 1024, 1024);
  await both(`logo/tile/tile-${ink}`, svg("0 0 100 100", tile(color), "Invite Me"), 1024, 1024);
  await both(`logo/wordmark/wordmark-${ink}`, svg(`0 -108 ${Math.ceil(shapes.name.width)} 112`, path(shapes.name.d, color), "Invite Me"), 1600, Math.round((1600 * 112) / shapes.name.width));
  await both(`logo/horizontal/horizontal-${ink}`, svg(`0 0 ${Math.ceil(LOGO_WIDTH)} 100`, horizontal(color), "Invite Me"), 1600, Math.round(160_000 / LOGO_WIDTH));
  await both(`logo/stacked/stacked-${ink}`, svg(`0 0 ${Math.ceil(STACK_WIDTH)} 222`, stacked(color), "Invite Me"), 1200, Math.round((1200 * 222) / STACK_WIDTH));
}

// ---------------------------------------------------------------- icons
/** The letters on a betel square; `share` is how much of its height they fill. The system rounds the corners itself. */
const icon = (share: number) => svg("0 0 512 512", `<rect width="512" height="512" fill="${BETEL}"/>${markAt(256, 256, 512 * share, EDGE)}`, "Invite Me");
await both("icons/favicon", svg("0 0 32 32", `<rect width="32" height="32" rx="7" fill="${BETEL}"/>${markAt(16, 16, 20, EDGE)}`, "Invite Me"), 32, 32);
await Bun.write(join(BRAND, "icons/app-icon.svg"), icon(0.54));
png(icon(0.54), "icons/icon-512.png", 512, 512);
png(icon(0.54), "icons/icon-192.png", 192, 192);
png(icon(0.54), "icons/apple-touch-icon.png", 180, 180);
// Android may clip this one to a circle, so the letters stay well inside.
await Bun.write(join(BRAND, "icons/app-icon-maskable.svg"), icon(0.42));
png(icon(0.42), "icons/icon-maskable-512.png", 512, 512);

// ---------------------------------------------------------------- patterns
type Palette = { ground: string; line: string; one: string; two: string };
const LIGHT: Palette = { ground: CHUNAM, line: BETEL, one: LEAF, two: BETEL };
const DARK: Palette = { ground: BETEL, line: EDGE, one: YOUNG, two: EDGE };
type Tile = { width: number; height: number; body: string };

const leaf = (x: number, y: number, turn: number, scale: number, fill: string) => path(shapes.leafRibbed, fill, `translate(${x} ${y}) rotate(${turn}) scale(${scale})`);
/** A leaf lying on others: its ribs and a line around it are the colour of the ground. */
const laid = (x: number, y: number, turn: number, scale: number, fill: string, ground: string) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})"><path d="${shapes.leaf}" fill="${ground}" stroke="${ground}" stroke-width="7" stroke-linejoin="round"/>${path(shapes.leafRibbed, fill)}</g>`;

/** Betel stacked for giving, each row lying over the one behind. */
function sheaf({ ground }: Palette): Tile {
  const [front, back] = ground === BETEL ? [LEAF, BETEL_SOFT] : [EDGE, YOUNG];
  let body = "";
  for (let row = -1; row <= 5; row++) for (let i = -1; i <= 2; i++) body += laid(i * 100 + (row % 2 ? 50 : 0), row * 60 + 16, 0, 0.93, row % 2 ? back : front, ground);
  return { width: 100, height: 120, body };
}

/** The diamond weave of a Dumbara mat, drawn with the fold of the envelope, a leaf in each diamond. */
function lattice({ line, one }: Palette): Tile {
  let body = `<path d="M0 0L120 72M120 0L0 72" stroke="${line}" stroke-width="3" stroke-linecap="square"/>`;
  for (const [x, y] of [[60, 0], [60, 72], [0, 36], [120, 36]] as const) body += leaf(x, y + 15, 0, 0.36, one);
  return { width: 120, height: 72, body };
}

/** Eight leaves round the rim of a dish, four with their tips to its middle. */
const dish = (x: number, y: number, outer: string, inner: string) =>
  Array.from({ length: 8 }, (_, i) => `<g transform="translate(${x} ${y}) rotate(${i * 45})">${leaf(0, -51, 0, 0.41, outer)}</g>`).join("") + buds(x, y, inner);
const buds = (x: number, y: number, fill: string) => Array.from({ length: 4 }, (_, i) => `<g transform="translate(${x} ${y}) rotate(${i * 90})">${leaf(0, -37, 180, 0.31, fill)}</g>`).join("");
function heppuwa({ one, two }: Palette): Tile {
  const corners = [[0, 0], [210, 0], [0, 210], [210, 210]] as const;
  return { width: 210, height: 210, body: dish(105, 105, two, one) + corners.map(([x, y]) => buds(x, y, one)).join("") };
}

/** Two families, side by side: leaves up, leaves down. */
function pairs({ one, two }: Palette): Tile {
  let body = "";
  for (const x of [-54, 0, 54, 108, 162]) body += (x / 54) % 2 ? leaf(x, 14, 180, 0.6, one) : leaf(x, 70, 0, 0.6, two);
  return { width: 108, height: 84, body };
}

const PATTERNS = { sheaf, lattice, heppuwa, pairs };
type PatternName = keyof typeof PATTERNS;
const tileSvg = ({ width, height, body }: Tile, ground: string, name: string) => svg(`0 0 ${width} ${height}`, `<rect width="${width}" height="${height}" fill="${ground}"/>${body}`, `Invite Me pattern: ${name}`);

/** A pattern filling an area, for a picture. `zoom` is its size. */
function fillWith(id: string, name: PatternName, palette: Palette, zoom: number, ground = palette.ground) {
  const { width, height, body } = PATTERNS[name](palette);
  return `<defs><pattern id="${id}" width="${width}" height="${height}" patternUnits="userSpaceOnUse" patternTransform="scale(${zoom})"><rect width="${width}" height="${height}" fill="${ground}"/>${body}</pattern></defs>`;
}

for (const name of Object.keys(PATTERNS) as PatternName[]) {
  for (const [tone, palette] of [["light", LIGHT], ["dark", DARK]] as const) {
    const tile = PATTERNS[name](palette);
    await both(`patterns/${name}/${name}-${tone}`, tileSvg(tile, palette.ground, name), tile.width * 4, tile.height * 4);
    png(svg("0 0 1200 800", `${fillWith("p", name, palette, 1.5)}<rect width="1200" height="800" fill="url(#p)"/>`, name), `patterns/${name}/${name}-${tone}-sample.png`, 1200, 800);
  }
}

// ---------------------------------------------------------------- visuals
/** The mark drawn large in its two parts, the guest and the doorways. */
const DOORS_AT = shapes.mark.indexOf("M25 94");
const guestAndDoors = (x: number, y: number, scale: number, guest: string, doors: string) => `<g transform="translate(${x} ${y}) scale(${scale})">${path(shapes.mark.slice(0, DOORS_AT), guest)}${path(shapes.mark.slice(DOORS_AT), doors)}</g>`;
const text = (line: { d: string }, x: number, y: number, capital: number, fill: string) => path(line.d, fill, `translate(${x} ${y}) scale(${capital / 100})`);
const lockup = (x: number, y: number, scale: number, ink: string) => `<g transform="translate(${x} ${y}) scale(${scale})">${horizontal(ink)}</g>`;

/** A hand of leaves, spread from one stem. */
function fan(x: number, y: number, scale: number, ground: string) {
  const rows = [
    { count: 13, out: 330, spread: 78, fill: BETEL },
    { count: 10, out: 225, spread: 72, fill: LEAF },
    { count: 7, out: 120, spread: 62, fill: EDGE },
  ];
  const leaves = rows.flatMap(({ count, out, spread, fill }) =>
    Array.from({ length: count }, (_, i) => `<g transform="rotate(${(-spread + (2 * spread * i) / (count - 1)).toFixed(2)})">${laid(0, -out, 0, 1.45, fill, ground)}</g>`),
  );
  return `<g transform="translate(${x} ${y}) scale(${scale})">${leaves.join("")}</g>`;
}

/** Twelve seats at a table: most are coming, one may, two have not said. */
function table(x: number, y: number, scale: number) {
  const answers = [LEAF, LEAF, LEAF, TURMERIC, LEAF, LEAF, PAPER, LEAF, LEAF, LEAF, PAPER, LEAF];
  return `<g transform="translate(${x} ${y}) scale(${scale})"><circle r="205" fill="${PAPER}"/>${markAt(0, 0, 150, BETEL)}${answers.map((fill, i) => `<g transform="rotate(${i * 30})">${leaf(0, -250, 0, 1.12, fill)}</g>`).join("")}</g>`;
}

await both(
  "visuals/share-banner-1200x630",
  svg("0 0 1200 630", `<rect width="1200" height="630" fill="${EDGE}"/>${fillWith("p", "sheaf", DARK, 0.115)}${guestAndDoors(690, 76, 4.7, LEAF, "url(#p)")}${lockup(72, 68, 0.72, BETEL)}${text(shapes.perFamily[0]!, 72, 392, 48, BETEL)}${text(shapes.perFamily[1]!, 72, 468, 48, BETEL)}${text(shapes.occasion, 72, 544, 20, BETEL)}`, "Invite Me: invitations, one link per family"),
  1200,
  630,
);
await both(
  "visuals/github-social-1280x640",
  svg("0 0 1280 640", `${fillWith("p", "sheaf", DARK, 1.2)}<rect width="1280" height="640" fill="${BETEL}"/><rect x="820" width="460" height="640" fill="url(#p)"/>${lockup(80, 196, 1.4, PAPER)}${text(shapes.occasion, 80, 420, 22, YOUNG)}`, "Invite Me"),
  1280,
  640,
);
await both("visuals/avatar-1024", icon(0.48), 1024, 1024);
await both("visuals/sheaf-1600x1000", svg("0 0 1600 1000", `<rect width="1600" height="1000" fill="${YOUNG}"/>${fan(800, 1130, 1.95, YOUNG)}`, "A sheaf of betel leaves"), 1600, 1000);
await both("visuals/doorways-1600x1000", svg("0 0 1600 1000", `<rect width="1600" height="1000" fill="${CHUNAM}"/>${fillWith("p", "sheaf", DARK, 0.14)}${guestAndDoors(408, 116, 8, LEAF, "url(#p)")}`, "A guest at the door"), 1600, 1000);
await both("visuals/table-1600x1000", svg("0 0 1600 1000", `<rect width="1600" height="1000" fill="${YOUNG}"/>${table(1130, 500, 1.18)}${text(shapes.leafSeat, 96, 524, 48, BETEL)}`, "One leaf, one seat"), 1600, 1000);

// ---------------------------------------------------------------- concepts not chosen
const cutLeaf = (id: string, transform: string, over: string) => `<mask id="${id}"><rect x="-20" y="-20" width="140" height="140" fill="#fff"/><path d="${shapes.leaf}" transform="${over}" stroke="#000" stroke-width="13"/></mask><g mask="url(#${id})">${path(shapes.leafRibbed, BETEL, transform)}</g>`;
const right = "translate(57 84) rotate(16) scale(.7)";
const concepts = [
  // An open envelope with a leaf for its flap: heavy, and more a plant than an invitation.
  path(shapes.envelope, BETEL),
  // An envelope closed by a leaf: reads as a love letter.
  `<mask id="a"><rect width="100" height="100" fill="#fff"/><path d="${shapes.leaf}" transform="translate(50 24) scale(.56 -.56)" stroke="#000" stroke-width="15"/></mask><rect x="6" y="26" width="88" height="62" rx="11" fill="${BETEL}" mask="url(#a)"/>${path(shapes.leafRibbed, BETEL, "translate(50 24) scale(.56 -.56)")}`,
  // One leaf alone: says nothing of an invitation.
  path(shapes.leafRibbed, BETEL, "translate(50 82) scale(.78)"),
  // Two leaves for a couple: too busy when small, and wrong for a birthday.
  cutLeaf("c", "translate(42 84) rotate(-20) scale(.7)", right) + path(shapes.leafRibbed, BETEL, right),
];
await both("concepts/not-chosen", svg("0 0 560 140", `<rect width="560" height="140" fill="${PAPER}"/>${concepts.map((body, i) => `<g transform="translate(${20 + i * 140} 20)">${body}</g>`).join("")}`, "Concepts not chosen"), 1680, 420);

// ---------------------------------------------------------------- reference sheet
const figure = (file: string, tone: "light" | "dark" = "light") => `<figure><a class="${tone}" href="${file}"><img src="${file}" alt="" loading="lazy"></a><figcaption>${file}</figcaption></figure>`;
const toneOf = (ink: string) => (ink === "paper" || ink === "white" ? "dark" : "light");
const colours = [["Betel", BETEL, "Ink, dark grounds"], ["Leaf edge", EDGE, "The logo on betel"], ["Young leaf", YOUNG, "Pale fields"], ["Leaf", LEAF, "Leaves"], ["Paper", PAPER, "The logo on photos and dark grounds"], ["Chunam", CHUNAM, "The page"]] as const;
await Bun.write(
  join(BRAND, "index.html"),
  `<!doctype html>
<html lang="en">
<!-- Made by source/build.ts. Change it there. -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Invite Me brand</title>
<link rel="icon" href="icons/favicon.svg">
<style>
  * { box-sizing: border-box; margin: 0 }
  body { background: ${CHUNAM}; color: ${BETEL}; font: 500 16px/1.5 Manrope, system-ui, sans-serif; padding: clamp(20px, 5vw, 72px); max-width: 1440px; margin: auto }
  header img { display: block; width: min(420px, 80%); margin-bottom: 24px }
  p { max-width: 65ch }
  h2 { font: 650 28px/1.2 "Anek Latin", Manrope, system-ui, sans-serif; margin: 72px 0 8px }
  .row { display: grid; gap: 28px 20px; margin-top: 24px; grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--w, 220px)), 1fr)); align-items: end }
  .wide { --w: 420px }
  figure a { display: grid; place-items: center; border-radius: 12px; overflow: hidden }
  .logo figure a { padding: 28px; min-height: 170px }
  .light { background: ${PAPER} } .dark { background: ${BETEL} }
  a:focus-visible { outline: 3px solid ${LEAF}; outline-offset: 3px }
  img { max-width: 100%; height: auto; display: block }
  .logo img { max-height: 130px } .wide:not(.logo) img { width: 100% }
  figcaption { font-size: 13px; margin-top: 8px; overflow-wrap: anywhere }
  .colour { height: 96px; border-radius: 12px; margin-bottom: 8px; border: 1px solid #d3dac6 }
</style>
<header>
  <img src="logo/horizontal/horizontal-betel.svg" alt="Invite Me">
  <p>The i is a guest and the m two doorways. The patterns are betel leaves, the way close family are invited in Sri Lanka. Press any picture to open its file. README.md says which one to use.</p>
</header>
${(["horizontal", "stacked", "tile", "mark", "wordmark"] as const).map((kind) => `<h2>${{ horizontal: "Logo", stacked: "Logo, stacked", tile: "Tile", mark: "Letters", wordmark: "Name alone" }[kind]}</h2>\n<div class="row logo">${Object.keys(INKS).map((ink) => figure(`logo/${kind}/${kind}-${ink}.svg`, toneOf(ink))).join("")}</div>`).join("\n")}
<h2>Icons</h2>
<div class="row logo">${["favicon.svg", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"].map((file) => figure(`icons/${file}`)).join("")}</div>
<h2>Patterns</h2>
<p>Each folder has the tile to repeat, as SVG and PNG, and a sample of it filling an area.</p>
<div class="row wide">${Object.keys(PATTERNS).flatMap((name) => ["light", "dark"].map((tone) => figure(`patterns/${name}/${name}-${tone}-sample.png`))).join("")}</div>
<h2>Visuals</h2>
<div class="row wide">${["share-banner-1200x630", "github-social-1280x640", "doorways-1600x1000", "sheaf-1600x1000", "table-1600x1000", "avatar-1024"].map((name) => figure(`visuals/${name}.png`)).join("")}</div>
<h2>Colours</h2>
<div class="row">${colours.map(([name, hex, use]) => `<div><div class="colour" style="background:${hex}"></div><strong>${name}</strong> ${hex}<br>${use}</div>`).join("")}</div>
</html>
`,
);

const total = pictures.length;
await Promise.all(
  Array.from({ length: 6 }, async (_, worker) => {
    for (let next = pictures.pop(); next; next = pictures.pop()) await draw(next, worker);
  }),
);
for (const file of ["favicon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"]) copyFileSync(join(BRAND, "icons", file), join(PUBLIC, file));
console.log(`${total} pictures`);
rmSync(work, { recursive: true, force: true, maxRetries: 5 });
console.log("brand built");
