/**
 * Writes what search engines and link previews read, from the app's own code, into `apps/web/public`:
 * the share images under `og/`, the manifest, `sitemap.xml` and `llms.txt`. Icons come from `brand/` (see brand/source/build.ts).
 *
 * Needs a built web app (`apps/web/dist`) and Chrome or Edge. `bun run seo-assets` does both steps; the
 * deploy runs it before publishing. Set `CHROME_PATH` if the browser isn't found.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { PRESETS as DESIGNS } from "../packages/api/src/invites/card";
import { NO_GUEST, sampleCard } from "../apps/web/src/presets/sample";
import { FIELD, SWATCHES } from "../apps/web/src/presets/swatches";
import { HOME_DESCRIPTION, QUESTIONS, SITE_URL } from "../apps/web/src/lib/seo";

const WEB = resolve(import.meta.dir, "../apps/web");
const DIST = join(WEB, "dist");
const PUBLIC = join(WEB, "public");

const chrome = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((path) => path && existsSync(path));
if (!chrome) throw new Error("No Chrome or Edge found. Set CHROME_PATH.");

// The built server only exists after the web build, so it can only be loaded at run time.
const app = (await import(pathToFileURL(join(DIST, "server/server.js")).href)).default;
const pages = new Map<string, string>();
const server = Bun.serve({
  port: 0,
  idleTimeout: 120,
  async fetch(request) {
    const path = decodeURIComponent(new URL(request.url).pathname);
    const own = pages.get(path);
    if (own) return new Response(own, { headers: { "content-type": "text/html; charset=utf-8" } });
    if (path !== "/" && !path.includes("..")) {
      const file = Bun.file(join(DIST, "client", path));
      if (await file.exists()) return new Response(file);
    }
    return app.fetch(request);
  },
});
const origin = `http://127.0.0.1:${server.port}`;

/** Each design's name and one line about it, as its own page states them. */
const designs = await Promise.all(
  DESIGNS.map(async (id) => {
    const html = await (await fetch(`${origin}/designs/${id}`)).text();
    const name = html.match(/<title>(.*?) (?:wedding|birthday) invitation design/)?.[1];
    const blurb = html.match(/name="description" content="(.*?) Try it free/)?.[1];
    const maker = html.match(/name="author" content="(.*?)"/)?.[1];
    if (!name || !blurb || !maker) throw new Error(`Could not read the name of ${id} from its page`);
    return { id, name, blurb, maker };
  }),
);

// More than one page can have an `index` stylesheet; the app's own is the one that names its typeface.
const assets = join(DIST, "client/assets");
const stylesheet = readdirSync(assets).find((file) => /^index-.*\.css$/.test(file) && readFileSync(join(assets, file), "utf8").includes("Anek Latin"));
if (!stylesheet) throw new Error("No built stylesheet. Run the web build first.");

const [PAPER, INK] = ["#fdf9ee", "#12392a"];
const lockup = (colour: "betel" | "paper") => readFileSync(join(WEB, `../../brand/logo/horizontal/horizontal-${colour}.svg`), "utf8").replace("<svg ", '<svg height="58" ');
const picture = (file: string) => `data:image/webp;base64,${readFileSync(join(WEB, "src/presets", file)).toString("base64")}`;
/** What stands on the Designs page: araliya from the top corner and an oil lamp. */
const araliya = (style: string) => `<img src="${picture("mayura-raathri/art/araliya.webp")}" style="position:absolute;${style}">`;
const lamp = (style: string) => `<img src="${picture("ran-poruwa/art/lamp.webp")}" style="position:absolute;${style}">`;
const MAROON = "#802c3a";
/** Pale words on a deep colour, dark ones on a light one. */
const isDeep = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r! + 0.587 * g! + 0.114 * b! < 150;
};

/** Each design as the app draws it on a phone and on a computer, photographed on its own so that a blank one is noticed and taken again. */
const shots = new Map<string, string>();
/** Such a picture, shrunk into place. */
function screen(id: string, width: number, height: number, left: number, top: number, scale: number, tilt = 0) {
  return `<img src="${shots.get(`${id}-${width}`)}" style="position:absolute;left:${left}px;top:${top}px;width:${width * scale}px;height:${height * scale}px;transform:rotate(${tilt}deg);box-shadow:0 24px 60px rgb(0 0 0/.42)">`;
}
const phone = (id: string, left: number, top: number, scale: number, tilt = 0) => screen(id, 390, 844, left, top, scale, tilt);

function share(title: string, line: string, art: string, background: string, size: number) {
  const deep = isDeep(background);
  return `<!doctype html><link rel="stylesheet" href="/assets/${stylesheet}"><body style="margin:0;width:1200px;height:630px;overflow:hidden;background:radial-gradient(circle at 72% 40%,color-mix(in oklab,${background} 84%,white),${background} 45%,color-mix(in oklab,${background} 78%,black));color:${deep ? PAPER : INK};position:relative">
${art}<div style="position:absolute;left:64px;top:52px">${lockup(deep ? "paper" : "betel")}</div>
<div style="position:absolute;left:64px;top:150px;bottom:56px;width:500px;display:flex;flex-direction:column;justify-content:center;gap:26px">
<div style="font:800 ${size}px/0.95 'Anek Latin Variable';letter-spacing:-.02em;font-stretch:80%">${title}</div>
<div style="font:600 29px/1.35 'Manrope Variable',sans-serif">${line}</div></div></body>`;
}

const profile = mkdtempSync(join(tmpdir(), "seo-assets-"));
// The first visit to a preview loads its code, which can outlast the browser's patience and leave the card blank.
for (const id of DESIGNS) await (await fetch(`${origin}/preview/${id}?lite=1`)).text();
for (const id of DESIGNS) {
  for (const [width, height] of [[390, 844], [1440, 900]] as const) {
    const html = `<body style="margin:0"><iframe src="/preview/${id}?lite=1" style="display:block;border:0;width:${width}px;height:${height}px"></iframe>`;
    shots.set(`${id}-${width}`, `data:image/webp;base64,${Buffer.from(await poster(`${id}-${width}`, html, width, height, width)).toString("base64")}`);
  }
}

const shares: Record<string, string> = {
  home: share("Invitations, one link per family.", "Send on WhatsApp. See who is coming.", phone("traditional-golden-caller", 612, 70, 0.66, -8) + phone("nelum", 926, 70, 0.66, 8) + phone("palace-doors", 752, 28, 0.75), MAROON, 82),
  designs: share(`${designs.length} designs. Try every one.`, "See each card exactly as your guests will.", phone("sanni-tiles", 580, 110, 0.55, -13) + phone("mayura-raathri", 1004, 110, 0.55, 13) + phone("poppy-press", 672, 66, 0.62, -6) + phone("ran-poruwa", 886, 66, 0.62, 6) + phone("beira-dusk", 762, 30, 0.72), "#12392a", 82),
  // Shown for private links, so it names nobody.
  invited: share("You're invited.", "Open your invitation and tell them if you're coming.", araliya("right:-60px;top:-40px;width:460px") + lamp("right:270px;bottom:-30px;height:600px"), MAROON, 110),
};
for (const { id, name, blurb } of designs) {
  // On the design's own colour, as its page is: the computer layout running off the edge, with the phone one in front.
  const field = FIELD[id] ?? Object.values(SWATCHES[id])[0]!.at(-1)!;
  shares[id] = share(name, blurb, screen(id, 1440, 900, 760, 96, 0.49) + phone(id, 604, 36, 0.66, -4), field, name.length > 14 ? 80 : 104);
}

async function capture(path: string, html: string, width: number, height: number) {
  pages.set(path, html);
  const file = join(profile, "shot.png");
  rmSync(file, { force: true });
  // A busy machine now and then gets no picture out of the browser; it is asked again.
  for (let tries = 0; tries < 3 && !existsSync(file); tries++) {
    const run = Bun.spawn(
      [chrome!, "--headless=new", "--no-sandbox", "--hide-scrollbars", "--force-device-scale-factor=1", `--user-data-dir=${profile}`, `--window-size=${width},${height}`, "--virtual-time-budget=12000", `--screenshot=${file}`, origin + path],
      { stdout: "ignore", stderr: "ignore", timeout: 90_000 },
    );
    await run.exited;
  }
  if (!existsSync(file)) throw new Error(`The browser drew nothing for ${path}`);
  return new Bun.Image(await Bun.file(file).bytes()).resize(width, height);
}

mkdirSync(join(PUBLIC, "og"), { recursive: true });
for (const [name, html] of Object.entries(shares)) {
  const image = await capture(`/_og/${name}`, html, 1200, 630);
  await Bun.write(join(PUBLIC, "og", `${name}.jpg`), await image.jpeg({ quality: 82 }).bytes());
  console.log(`og/${name}.jpg`);
}
/** A picture of a card, `out` pixels wide. A heavy design can still be blank when the shutter fires: it packs to almost nothing, so it is taken again. */
async function poster(name: string, html: string, width: number, height: number, out: number) {
  for (let tries = 0; tries < 4; tries++) {
    const image = await capture(`/_thumb/${name}`, html, width, height);
    const bytes = await image.resize(out, Math.round((height * out) / width)).webp({ quality: 80 }).bytes();
    if (bytes.length > 5_000) return bytes;
  }
  throw new Error(`The browser drew a blank picture of ${name}`);
}

// The pictures the public pages show for each design's sample card, one for each of its colours.
mkdirSync(join(PUBLIC, "thumbs"), { recursive: true });
const posters: string[] = [];
const drawn = new Set<number | bigint>();
for (const { id } of designs) {
  const variants = Object.keys(SWATCHES[id]);
  for (const variant of variants.length ? variants : [""]) {
    const name = variant ? `${id}-${variant}` : id;
    const html = `<body style="margin:0"><iframe src="/preview/${id}?poster=1&variant=${variant}" style="display:block;border:0;width:720px;height:1280px"></iframe>`;
    const bytes = await poster(name, html, 720, 1280, 540);
    // Swatches that change something off the poster (a jewel, say) draw the same picture; one copy is enough.
    const hash = Bun.hash(bytes);
    if (drawn.has(hash)) continue;
    drawn.add(hash);
    await Bun.write(join(PUBLIC, "thumbs", `${name}.webp`), bytes);
    posters.push(name);
    console.log(`thumbs/${name}.webp`);
  }
}
// The home page's sample cards, as pictures: the guest's view and the three printed papers.
const homeCards = [
  { name: "home-guest", path: "/preview/sanni-tiles?lite=1", height: 693, party: null },
  { name: "home-print-a4", path: "/preview/traditional-golden-caller?print=1", height: 552, party: NO_GUEST },
  { name: "home-print-a5", path: "/preview/traditional-golden-caller?print=1", height: 552, party: null },
  { name: "home-print-a6", path: "/preview/traditional-golden-caller?print=1", height: 552, party: { ...NO_GUEST, displayName: "Aunty Kumari", ageGroup: "elder", seats: 1 } },
];
for (const { name, path, height, party } of homeCards) {
  // The preview page asks for its content; with none sent it shows the sample family.
  const send = party
    ? `<script>addEventListener("message",(e)=>{if(e.data?.type==="invite-preview-ready")e.source.postMessage({type:"invite-preview",card:${JSON.stringify(sampleCard("traditional-golden-caller"))},party:${JSON.stringify(party)}},location.origin)})</script>`
    : "";
  const html = `<body style="margin:0">${send}<iframe src="${path}" style="display:block;border:0;width:390px;height:${height}px;transform:scale(2);transform-origin:0 0"></iframe>`;
  await Bun.write(join(PUBLIC, "thumbs", `${name}.webp`), await poster(name, html, 780, height * 2, 780));
  posters.push(name);
  console.log(`thumbs/${name}.webp`);
}
// Hash the drawn images so any change to them gives the addresses a new ?v= and busts their caches.
const hasher = new Bun.CryptoHasher("sha256");
for (const file of [...Object.keys(shares).map((n) => `og/${n}.jpg`), ...posters.map((n) => `thumbs/${n}.webp`)].sort()) {
  hasher.update(file);
  hasher.update(await Bun.file(join(PUBLIC, file)).bytes());
}
const version = hasher.digest("hex").slice(0, 8);
await Bun.write(join(WEB, "src/lib/og-version.ts"), `// Generated by scripts/seo-assets.ts — do not edit.\nexport const OG_VERSION = "${version}";\n`);
console.log(`src/lib/og-version.ts (${version})`);

await Bun.write(
  join(PUBLIC, "manifest.webmanifest"),
  `${JSON.stringify(
    {
      name: "Invite Me — Invitations",
      short_name: "Invite Me",
      description: HOME_DESCRIPTION,
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: "#f4f8e9",
      theme_color: "#12392a",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png", purpose: "any" },
      ],
    },
    null,
    2,
  )}\n`,
);

const paths = ["/", "/designs", "/privacy", "/terms", ...designs.map((design) => `/designs/${design.id}`)];
await Bun.write(
  join(PUBLIC, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`).join("\n")}\n</urlset>\n`,
);
await Bun.write(
  join(PUBLIC, "llms.txt"),
  `# Invite Me

> ${HOME_DESCRIPTION}

Made by Tenuka Omaljith (https://tenu22.dev). Source code: https://github.com/Tenuka22/invite-me (AGPL-3.0-or-later).

## Pages

- [Home](${SITE_URL}/): what it does and how replies are counted
- [Designs](${SITE_URL}/designs): all ${designs.length} designs, each with a live preview
- [Privacy policy](${SITE_URL}/privacy): what is stored, who can see it, and how to delete it
- [Terms of use](${SITE_URL}/terms): your content, private links, and acceptable use
${designs.map((d) => `- [${d.name}](${SITE_URL}/designs/${d.id}): ${d.blurb.replaceAll("&#x27;", "'")} Designed by ${d.maker}.`).join("\n")}

## Questions

${QUESTIONS.map(({ q, a }) => `### ${q}\n\n${a}`).join("\n\n")}
`,
);

server.stop(true);
rmSync(profile, { recursive: true, force: true });
process.exit(0);
