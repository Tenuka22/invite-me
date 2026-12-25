/*
 * The drawing kit Sethun's four cards (Field, Kite, Bloom, Handa) share: measuring the real ink of a word, the
 * silk ribbons and the easing curves. A straight port of the cards' `lib.js`; numbers are kept as designed.
 */
import { quads } from "./quads";

/** A point on a ribbon's centre line: x, y and half its width. */
export type Pt = readonly [number, number, number];
export type Rgb = readonly [number, number, number];

/** The real ink box of a word in a font: how far it reaches left of its origin, right, up and down, and its width. */
export function ink(text: string, font: string) {
  const measurer = document.createElement("canvas").getContext("2d")!;
  measurer.font = font;
  const m = measurer.measureText(text);
  return {
    l: m.actualBoundingBoxLeft,
    r: m.actualBoundingBoxRight,
    u: m.actualBoundingBoxAscent,
    d: m.actualBoundingBoxDescent,
    w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
  };
}

/** The size that makes a word's ink exactly `w` wide, capped at `max` so short names stay sane. */
export function fit(text: string, family: string, w: number, max: number) {
  const k = ink(text, `200px ${family}`);
  return Math.min(max, (200 * w) / k.w);
}

/** A Catmull-Rom curve through the points, sampled every `step`. */
export function spline(points: readonly Pt[], step = 0.03): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i - 1] ?? points[i]!;
    const b = points[i]!;
    const c = points[i + 1]!;
    const d = points[i + 2] ?? c;
    for (let t = 0; t < 1; t += step) {
      const at = (k: number) =>
        0.5 *
        (2 * b[k]! +
          (c[k]! - a[k]!) * t +
          (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t +
          (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t * t * t);
      out.push([at(0), at(1), at(2)]);
    }
  }
  return out;
}

/** A ribbon through the centre points, shaded in strands so it reads as silk. Drawn from `from` to `to` of its length. */
export function ribbon(
  g: CanvasRenderingContext2D,
  points: readonly Pt[],
  col: readonly [Rgb, Rgb],
  from = 0,
  to = 1,
) {
  const s = spline(points);
  const n = s.length;
  const i0 = Math.floor(n * from);
  const i1 = Math.floor(n * to);
  const N = 13;
  const out = quads(g);
  const normal = (i: number) => {
    const a = s[Math.max(0, i - 1)]!;
    const b = s[Math.min(n - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as const;
  };
  for (let i = i0; i < i1 - 1; i++) {
    const A = normal(i);
    const B = normal(i + 1);
    const wa = Math.max(0.5, s[i]![2]);
    const wb = Math.max(0.5, s[i + 1]![2]);
    const lit = 0.5 + 0.5 * (A[0] * -0.6 + A[1] * -0.8);
    for (let k = 0; k < N; k++) {
      const u = (k / N) * 2 - 1;
      const v = ((k + 1.35) / N) * 2 - 1;
      const sh = Math.min(
        1,
        Math.max(
          0,
          0.18 +
            0.62 * lit * (1 - u * u * 0.55) +
            0.06 * Math.sin(k * 1.3 + i * 0.02) +
            0.16 * Math.sin(i * 0.031) +
            (u < -0.6 ? 0.12 : 0),
        ),
      );
      const e = (p: Pt, nrm: readonly [number, number], w: number, t: number) =>
        [p[0] + nrm[0] * w * t, p[1] + nrm[1] * w * t] as const;
      const p1 = e(s[i]!, A, wa, u);
      const p2 = e(s[i]!, A, wa, Math.min(1, v));
      const dx = (s[i + 1]![0] - s[i]![0]) * 0.35;
      const dy = (s[i + 1]![1] - s[i]![1]) * 0.35;
      const p3 = e(s[i + 1]!, B, wb, Math.min(1, v));
      const p4 = e(s[i + 1]!, B, wb, u);
      out.add(
        p1[0],
        p1[1],
        p2[0],
        p2[1],
        p3[0] + dx,
        p3[1] + dy,
        p4[0] + dx,
        p4[1] + dy,
        Math.round(col[0][0] * (1 - sh) + col[1][0] * sh),
        Math.round(col[0][1] * (1 - sh) + col[1][1] * sh),
        Math.round(col[0][2] * (1 - sh) + col[1][2] * sh),
      );
    }
  }
  out.end();
}

/**
 * Silk: a flat ribbon that turns over as it flies. It goes thin where it turns and shows its darker back in between.
 * `front` and `back` are three-stop palettes; `turns` are half turns along its length.
 */
export function silk(
  g: CanvasRenderingContext2D,
  points: readonly Pt[],
  front: readonly Rgb[],
  back: readonly Rgb[],
  turns: readonly number[],
  from = 0,
  to = 1,
  step = 0.012,
  /** The share of the length, from its first drawn slice, over which it narrows to a point. 0 cuts it square. */
  taper = 0,
) {
  const s = spline(points, step);
  const n = s.length;
  const N = 26;
  const out = quads(g);
  const turnAt = (i: number) => {
    const f = (i / (n - 1)) * (turns.length - 1);
    const k = Math.min(turns.length - 2, Math.floor(f));
    const t = f - k;
    const e = t * t * (3 - 2 * t);
    return turns[k]! + (turns[k + 1]! - turns[k]!) * e;
  };
  const R = s.map((p, i) => {
    const a = s[Math.max(0, i - 1)]!;
    const b = s[Math.min(n - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const ph = turnAt(i) * Math.PI;
    const c = Math.cos(ph);
    const near = taper ? Math.min(1, Math.max(0, (i / (n - 1) - from) / taper)) : 1;
    return {
      x: p[0],
      y: p[1],
      nx: -(b[1] - a[1]) / l,
      ny: (b[0] - a[0]) / l,
      w: Math.max(0.55, p[2] * Math.abs(c)) * Math.sin((near * Math.PI) / 2),
      c,
      sn: Math.sin(ph),
    };
  });
  for (let i = Math.floor((n - 1) * from); i < Math.floor((n - 1) * to); i++) {
    const A = R[i]!;
    const B = R[i + 1]!;
    for (let k = 0; k < N; k++) {
      const u = (k / N) * 2 - 1;
      const v = Math.min(1, ((k + 1.4) / N) * 2 - 1);
      const uc = u * Math.sign(A.c || 1);
      let L =
        A.c > 0
          ? 0.62 + 0.3 * Math.cos((uc - 0.25 + A.sn * 0.9) * 1.9) - 0.34 * Math.abs(A.sn) ** 3
          : 0.4 + 0.34 * Math.cos((uc + 0.3 - A.sn * 0.8) * 1.8);
      L += 0.05 * Math.sin(u * 9 + i * 0.01);
      if (Math.abs(u) > 0.9) L += 0.1;
      L = Math.max(0, Math.min(1, L));
      const pal = A.c > 0 ? front : back;
      const a = L < 0.5 ? pal[0]! : pal[1]!;
      const b = L < 0.5 ? pal[1]! : pal[2]!;
      const t = L < 0.5 ? L * 2 : L * 2 - 1;
      const ox = (B.x - A.x) * 0.5;
      const oy = (B.y - A.y) * 0.5;
      out.add(
        A.x + A.nx * A.w * u,
        A.y + A.ny * A.w * u,
        A.x + A.nx * A.w * v,
        A.y + A.ny * A.w * v,
        B.x + B.nx * B.w * v + ox,
        B.y + B.ny * B.w * v + oy,
        B.x + B.nx * B.w * u + ox,
        B.y + B.ny * B.w * u + oy,
        Math.round(a[0] + (b[0] - a[0]) * t),
        Math.round(a[1] + (b[1] - a[1]) * t),
        Math.round(a[2] + (b[2] - a[2]) * t),
      );
    }
  }
  out.end();
}

/* ---- Easing ---- */
export const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** Progress 0 to 1 of `t` between `a` and `b`. */
export const sg = (t: number, a: number, b: number) => cl((t - a) / (b - a));
export const io = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export const oc = (x: number) => 1 - (1 - x) ** 3;
export const back = (x: number) => (x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A cleared canvas, scaled so one unit is one card pixel. */
export function paint(canvas: HTMLCanvasElement, ds: number) {
  const g = canvas.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.scale(ds, ds);
  return g;
}

/**
 * The lines marked `data-in` fade and rise in at that many seconds; `data-pop` ones grow in instead. The same in every
 * card. `t` is the card's own clock.
 */
export function fadeIns(lines: readonly HTMLElement[], t: number, still = false) {
  for (const d of lines) {
    const start = Number(d.dataset.in);
    const p = still ? 1 : sg(t, start, start + 0.55);
    const z = oc(p);
    d.style.opacity = String(cl(p * 1.6));
    d.style.transform =
      p >= 1
        ? ""
        : d.dataset.pop !== undefined
          ? `scale(${0.86 + 0.14 * back(p)})`
          : `translateY(${(1 - z) * 12}px)`;
  }
}

const SVG = "http://www.w3.org/2000/svg";

/** An SVG element with its attributes. Text goes in as a text node, so typed names are never read as markup. */
export function svg(
  tag: string,
  attrs: Record<string, string | number>,
  ...children: (SVGElement | string)[]
) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  for (const c of children) node.append(c);
  return node;
}

/** Waits for each face to load, so words are measured in the face they are drawn in. */
export function fontsReady(fonts: readonly string[], sample?: string) {
  return Promise.all(fonts.map((f) => document.fonts.load(f, sample)));
}

/**
 * Waits for each picture to load, so the first frame is drawn whole. A picture that fails is drawn without. Not
 * `decode()`: headless Chrome, which draws the share images, holds that promise until its time budget runs out.
 */
export function loaded(images: readonly HTMLImageElement[]) {
  return Promise.all(
    images.map((image) => {
      if (image.complete) return undefined;
      const { promise, resolve } = Promise.withResolvers<void>();
      image.addEventListener("load", () => resolve(), { once: true });
      image.addEventListener("error", () => resolve(), { once: true });
      return promise;
    }),
  );
}
