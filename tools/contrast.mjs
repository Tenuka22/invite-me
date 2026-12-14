/**
 * WCAG contrast checker for the token palette. Reads `role = value` pairs from argv
 * (or a file with `role: value` lines) and prints each ratio against the given background.
 *
 *   bun tools/contrast.mjs --bg oklch(0.975 0.014 85) text-muted=oklch(0.47 0.03 50)
 */

function parseColor(input) {
  const s = String(input).trim().toLowerCase();
  let m = /^oklch\(\s*([\d.]+)\s+([\d.-]+)\s+([\d.-]+)\s*(?:\/\s*([\d.]+)%?)?\s*\)$/.exec(s);
  if (m) return oklchToRgb(+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4] / 100);
  m = /^(?:#|0x)([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s);
  if (m) {
    const h = m[1];
    const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    return [parseInt(full.slice(0, 2), 16) / 255, parseInt(full.slice(2, 4), 16) / 255, parseInt(full.slice(4, 6), 16) / 255];
  }
  throw new Error(`cannot parse colour: ${input}`);
}

function oklchToRgb(L, C, H, alpha) {
  const rad = (H * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [r, g, bb, alpha];
}

function luminance([r, g, b]) {
  const f = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lin = [f(r), f(g), f(b)];
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function ratio(fg, bg) {
  const a = luminance(fg);
  const b = luminance(bg);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

const argv = process.argv.slice(2);
const bgArg = argv[argv.indexOf("--bg") + 1];
const bg = parseColor(bgArg);
console.log(`background ${bgArg}  (L=${luminance(bg).toFixed(4)})`);
for (const pair of argv.filter((a) => a.includes("="))) {
  const [name, value] = pair.split("=");
  const fg = parseColor(value);
  const r = ratio(fg, bg);
  const pass = r >= 4.5 ? "AA" : r >= 3 ? "AA-large" : "FAIL";
  console.log(`${name.padEnd(24)} ${value.padEnd(26)} ${r.toFixed(2)}:1  ${pass}`);
}
