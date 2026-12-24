/**
 * Verifies what Discord, WhatsApp and search engines read: complete share-card tags on every public
 * page, real 1200x630 JPEGs behind every og:image, a fallback card for app pages, and private links
 * that stay private. Builds the web app first, so CI can run this on its own (`bun run seo-check`).
 */
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { PRESETS } from "../packages/api/src/invites/card";
import { HOME_DESCRIPTION, OG_VERSION, SITE_NAME, SITE_URL } from "../apps/web/src/lib/seo";

const ROOT = resolve(import.meta.dir, "..");
const WEB = join(ROOT, "apps/web");
const PUBLIC = join(WEB, "public");
const DIST = join(WEB, "dist");

// The public pages call no API, but the built bundle still needs a URL for its preconnect/auth client.
process.env.VITE_SERVER_URL ??= "https://invite-me-api.tenu22.dev";
const build = Bun.spawnSync({
  cmd: ["bun", "x", "vite", "build"],
  cwd: WEB,
  env: process.env,
  stdout: "ignore",
  stderr: "pipe",
});
if (build.exitCode !== 0) throw new Error(`Web build failed:\n${new TextDecoder().decode(build.stderr)}`);

const app = (await import(pathToFileURL(join(DIST, "server/server.js")).href)).default;
const check = (condition: unknown, message: string) => {
  if (!condition) throw new Error(`SEO check failed: ${message}`);
};

/** Meta tags, title and canonical of a rendered page, keyed by property or name. */
function head(html: string) {
  const meta = new Map<string, string>();
  for (const match of html.matchAll(/<meta\s+([^>]+)>/g)) {
    const attrs = new Map<string, string>();
    for (const attr of match[1].matchAll(/([a-zA-Z:]+)="([^"]*)"/g)) attrs.set(attr[1], attr[2]);
    const key = attrs.get("property") ?? attrs.get("name");
    if (key) meta.set(key, attrs.get("content") ?? "");
  }
  return {
    meta,
    title: html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "",
    canonical: html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/)?.[1] ?? "",
    manifest: html.includes('rel="manifest" href="/manifest.webmanifest"'),
  };
}

const SECURITY_HEADERS = {
  "strict-transport-security": "max-age=31536000; includeSubDomains; preload",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "SAMEORIGIN",
  "content-security-policy": "frame-ancestors 'self'; base-uri 'none'",
  "cross-origin-opener-policy": "same-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

async function page(path: string) {
  const res = await app.fetch(new Request(SITE_URL + path));
  check(res.status === 200, `${path} returned ${res.status}`);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    const expected = path.startsWith("/i/") && name === "referrer-policy" ? "no-referrer" : value;
    check(res.headers.get(name) === expected, `${path} ${name} is ${res.headers.get(name)}`);
  }
  return head(await res.text());
}

const publicPaths = ["/", "/designs", "/privacy", "/terms", ...PRESETS.map((id) => `/designs/${id}`)];
const checkedImages = new Set<string>();

for (const path of publicPaths) {
  const { meta, title, canonical, manifest } = await page(path);
  check(title.length > 10, `${path} has no title`);
  check(meta.get("description"), `${path} has no description`);
  check(canonical === SITE_URL + path, `${path} canonical is ${canonical}`);
  check(manifest, `${path} has no web app manifest link`);
  check(meta.get("og:type") === "website", `${path} og:type`);
  check(meta.get("og:site_name") === SITE_NAME, `${path} og:site_name`);
  check(meta.get("og:url") === SITE_URL + path, `${path} og:url`);
  check(meta.get("og:title") === title, `${path} og:title differs from title`);
  check(meta.get("og:description") === meta.get("description"), `${path} og:description differs`);
  check(meta.get("twitter:card") === "summary_large_image", `${path} twitter:card`);
  check(meta.get("twitter:title") === title, `${path} twitter:title`);
  check(meta.get("twitter:image:alt"), `${path} twitter:image:alt`);

  const picture = meta.get("og:image");
  check(picture?.startsWith(`${SITE_URL}/og/`) && picture.endsWith(`?v=${OG_VERSION}`), `${path} og:image is ${picture}`);
  check(picture === meta.get("og:image:secure_url"), `${path} og:image:secure_url`);
  check(picture === meta.get("twitter:image"), `${path} twitter:image`);
  check(meta.get("og:image:type") === "image/jpeg", `${path} og:image:type`);
  check(meta.get("og:image:width") === "1200" && meta.get("og:image:height") === "630", `${path} og:image dimensions`);
  check(meta.get("og:image:alt"), `${path} og:image:alt`);

  const file = new URL(picture).pathname.slice(1);
  if (!checkedImages.has(file)) {
    checkedImages.add(file);
    const bytes = await Bun.file(join(PUBLIC, file)).bytes();
    check(bytes.byteLength > 10_000 && bytes.byteLength < 300_000, `${file} is ${bytes.byteLength} bytes`);
    const image = await new Bun.Image(bytes).metadata();
    check(image.width === 1200 && image.height === 630, `${file} is ${image.width}x${image.height}`);
  }
}

// App pages that set only a title still get a share card from the root head.
const login = await page("/login");
check(login.meta.get("og:image") === `${SITE_URL}/og/home.jpg?v=${OG_VERSION}`, "/login has no fallback share image");
check(login.meta.get("twitter:card") === "summary_large_image", "/login has no fallback twitter card");
check(login.meta.get("robots") === "noindex, follow", "/login robots");

// Legal pages are linked from the landing footer.
const home = await page("/");
check(home.meta.size > 0 && (await (await app.fetch(new Request(SITE_URL + "/"))).text()).includes('href="/privacy"'), "home has no privacy link");
check((await (await app.fetch(new Request(SITE_URL + "/"))).text()).includes('href="/terms"'), "home has no terms link");

// Private invite links must show the generic card and never leak the couple or a canonical URL.
const invite = await page("/i/sample/sample");
check(invite.meta.get("robots") === "noindex, nofollow", "private invite is not noindex, nofollow");
check(invite.meta.get("og:image") === `${SITE_URL}/og/invited.jpg?v=${OG_VERSION}`, "private invite wrong share card");
check(!invite.canonical, "private invite has a canonical link");
check(!invite.meta.get("description")?.includes(HOME_DESCRIPTION), "private invite leaks home description");
const inviteRes = await app.fetch(new Request(SITE_URL + "/i/sample/sample"));
check(inviteRes.headers.get("referrer-policy") === "no-referrer", "private invite leaks Referer");

const manifest = await Bun.file(join(PUBLIC, "manifest.webmanifest")).json();
check(manifest.short_name === SITE_NAME, "manifest short_name");
check(manifest.display === "standalone", "manifest display");
check(manifest.icons.some((icon: { purpose?: string }) => icon.purpose === "maskable"), "manifest has no maskable icon");
for (const icon of manifest.icons) {
  const bytes = await Bun.file(join(PUBLIC, icon.src.slice(1))).bytes();
  const image = await new Bun.Image(bytes).metadata();
  check(String(image.width) === icon.sizes.split("x")[0], `${icon.src} size`);
}
check((await Bun.file(join(PUBLIC, "robots.txt")).text()).includes(`Sitemap: ${SITE_URL}/sitemap.xml`), "robots.txt sitemap");
const headers = await Bun.file(join(PUBLIC, "_headers")).text();
check(headers.includes("/og/*") && headers.includes("/assets/*"), "_headers cache rules");

console.log(`SEO check passed: ${publicPaths.length} public pages, ${checkedImages.size} share images, fallback card, private link, manifest.`);
