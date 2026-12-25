import { type BuildContext, type Frame, OPEN } from "../sethun/card";
import { back, loaded, fadeIns, fontsReady, ink, io, lerp, oc, sg } from "../sethun/kit";

/*
 * The drawing of BLOOM, a port of the demo's script. Its numbers are in the demo's own canvas pixels (3 per card
 * pixel on the phone, 2 on the computer); the canvas here is `DS` per card pixel, so every drawing runs in demo
 * units under one transform. Only the shadow blur and the grain are in device pixels, and they are scaled by hand.
 */

const HANKEN = '"Bloom Hanken"';
const DAFOE = '"Bloom Dafoe"';
const LUX = '"Bloom Lux"';
const SIB = '"Bloom SiB"';
const SIH = '"Bloom SiH"';

/** The name's gold, the shared letter's orange, and the highlight the handwritten letter fades to. */
const PC = "#f3f07c";
const HC = "#ff8a4c";
const HE = "#fbf8a2";

/** The letters picked to share are the ones that read well when handwritten. */
const GOOD = "kyhgnmrdubtpwesafjq";

const SEG = new Intl.Segmenter("si", { granularity: "grapheme" });

/** Splits into whole written letters: a Sinhala letter keeps its vowel signs, and joined consonants stay together. */
function letters(text: string) {
  const out: string[] = [];
  for (const { segment } of SEG.segment(text)) {
    const last = out[out.length - 1];
    if (last?.endsWith("\u0DCA\u200D")) out[out.length - 1] = last + segment;
    else out.push(segment);
  }
  return out;
}

const key = (c: string, si: boolean) => (si ? c[0]! : c.toLowerCase());

type Ink = ReturnType<typeof ink>;
type Glyph = { c: string; s: number; x: number; y: number; hand?: boolean };
type Piece = {
  A: string;
  B: string;
  D: string;
  f: string;
  fs: string;
  a: Ink;
  b: Ink;
  d: Ink;
  o1: number;
  o2: number;
  w: number;
};

const ZERO: Ink = { l: 0, r: 0, u: 0, d: 0, w: 0 };

/** The first letter pair the two names can share: [index in the first, index in the second, letter], or null. */
function sharedPair(a: string, b: string, si: boolean): [number, number, string] | null {
  const A = letters(a),
    B = letters(b);
  let best: [number, number, string] | null = null;
  let bs = 99;
  const pos = (t: string[], k: string): [number, number] => {
    let r = -1,
      d = 99;
    for (let i = si ? 0 : 1; i < t.length; i++)
      if (key(t[i]!, si) === k) {
        const e =
          Math.abs(i - (t.length - 1) / 2) / t.length + (i === 0 || i === t.length - 1 ? 0.12 : 0);
        if (e < d) {
          d = e;
          r = i;
        }
      }
    return [r, d];
  };
  for (const k of new Set(A.map((c) => key(c, si)))) {
    if (!si && !GOOD.includes(k)) continue;
    const [i, d] = pos(A, k),
      [j, e] = pos(B, k);
    if (i < 0 || j < 0) continue;
    const v = d + e + (si ? 0 : GOOD.indexOf(k) * 0.045);
    if (v < bs) {
      bs = v;
      best = [i, j, k];
    }
  }
  return best;
}

/** Colour between two hex colours, `t` of the way. */
function mixc(a: string, b: string, t: number) {
  const f = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = f(a),
    B = f(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i]! - v) * t)).join(",")})`;
}

/** Wipes a canvas with a soft linear edge: the light that writes the "&" leaves the names behind it. */
function cut(
  o: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  p: number,
  K: number,
  CW: number,
  CH: number,
) {
  const w = (x1 - x0) * 0.25,
    X = x0 - w + (x1 - x0 + w) * p;
  o.save();
  o.setTransform(1, 0, 0, 1, 0, 0);
  o.globalCompositeOperation = "destination-in";
  const q = o.createLinearGradient(X * K, 0, (X + w) * K, w * 0.3 * K);
  q.addColorStop(0, "#000");
  q.addColorStop(1, "#0000");
  o.fillStyle = q;
  o.fillRect(0, 0, CW, CH);
  o.restore();
}

export async function buildBloom({ root, el, layout, words }: BuildContext): Promise<Frame> {
  const { wide, VW, VH, DS } = layout;
  const D = wide ? 2 : 3;
  const K = DS / D;
  const CW = VW * DS,
    CH = VH * DS;
  // The design's own size, in demo units. Extra width centres the text and widens the cover; extra height grows
  // the cover downward, leaving the names at the top.
  const DW = wide ? 1440 : 375;
  const DH = wide ? 900 : 812;
  const half = ((VW - DW) * D) / 2;
  const grow = (VW - DW) * D;
  const drop = (VH - DH) * D;
  const [N1, N2] = words.names;

  const garden = el<HTMLImageElement>("garden");
  const group = el<HTMLImageElement>("group");
  const stem = el<HTMLImageElement>("stem");
  const head = el<HTMLImageElement>("head");
  const names = el<HTMLCanvasElement>("names");
  const dust = el<HTMLCanvasElement>("dust");
  const sway = el("sway");
  const tilt = el("tilt");
  const cover = el("cover");
  const sharedEl = el("shared");
  const sharedText = el("sharedText");

  await fontsReady([
    '700 20px "Bloom Hanken"',
    '500 20px "Bloom Hanken"',
    '20px "Bloom Dafoe"',
    '20px "Bloom Lux"',
  ]);
  await fontsReady(['20px "Bloom SiB"', '20px "Bloom SiH"'], "ර");
  await loaded([garden, group, stem, head]);

  names.width = CW;
  names.height = CH;
  dust.width = CW;
  dust.height = CH;
  const ng = names.getContext("2d")!;
  const dc = dust.getContext("2d")!;
  const inn = [...root.querySelectorAll<HTMLElement>("[data-in]")];

  // names area in demo canvas pixels: left, width, last baseline, top, biggest letter
  const BX = wide
    ? { x: 112 + half, w: 1700, y: 1010, t: 236 }
    : { x: 66 + half, w: 993, y: 0, t: 0 };
  const DUST = Array.from({ length: wide ? 44 : 26 }, (_, i) => ({
    x: (i * 0.618) % 1,
    y: (i * 0.383) % 1,
    r: 0.5 + ((i * 0.271) % 1) * 1.1,
    s: 0.3 + ((i * 0.53) % 1) * 0.7,
  }));

  const SI = /[\u0D80-\u0DFF]/.test(N1 + N2);
  const FB = (s: number) => (SI ? `${s}px ${SIB}` : `700 ${s}px ${HANKEN}`);
  const HAND = SI ? SIH : DAFOE;
  const HS = SI ? 1.42 : 1.5;
  const FH = (s: number) => `${s * HS}px ${HAND}`;
  const SH = sharedPair(N1, N2, SI);

  function layoutOf(t: string, s: number): Piece {
    const L = letters(t),
      f = FB(s),
      fs = FH(s);
    if (!SH) {
      const a = ink(t, f);
      return { A: t, B: "", D: "", f, fs, a, b: ZERO, d: ZERO, o1: 0, o2: 0, w: a.w };
    }
    const k = t === N1 ? SH[0] : SH[1];
    const A = L.slice(0, k).join(""),
      B = L[k]!,
      D = L.slice(k + 1).join("");
    const a = A ? ink(A, f) : ZERO,
      b = ink(B, fs),
      d = D ? ink(D, f) : ZERO;
    const o1 = A ? s * (SI ? -0.05 : 0.035) : 0,
      o2 = D ? s * (SI ? -0.05 : 0.075) : 0;
    return { A, B, D, f, fs, a, b, d, o1, o2, w: a.w + b.w + d.w - o1 - o2 };
  }

  // Each name is drawn once, then its plain letters dissolve into grain toward the light beam.
  const PL: HTMLCanvasElement[] = [];
  function name(t: string, y: number, W: number, max: number): Glyph[] {
    let m = layoutOf(t, 100);
    const s = Math.min(max, (100 * W) / m.w);
    m = layoutOf(t, s);
    const x = BX.x;
    const c = document.createElement("canvas");
    c.width = CW;
    c.height = CH;
    const z = c.getContext("2d")!;
    z.setTransform(K, 0, 0, K, 0, 0);
    z.fillStyle = PC;
    z.font = m.f;
    z.fillText(m.A, x + m.a.l, y);
    const xb = x + m.a.w - m.o1;
    z.fillText(m.D, xb + m.b.w - m.o2 + m.d.l, y);

    const im = z.getImageData(0, 0, CW, CH),
      px = im.data;
    let sd = 9;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const n: [number, number, number][] = [];
    for (let i = 0; i < 9; i++)
      n.push([rnd() * BX.w + BX.x, y - rnd() * s * 0.8, s * (0.25 + rnd() * 0.35)]);
    const near = n.slice(0, 5);
    const yFrom = Math.max(0, Math.floor((y - s * 1.2) * K)),
      yTo = Math.min(CH, Math.ceil((y + s * 0.4) * K));
    for (let yy = yFrom; yy < yTo; yy++)
      for (let xx = 0; xx < CW; xx++) {
        const p = (yy * CW + xx) * 4 + 3;
        if (!px[p]) continue;
        const xd = xx / K,
          yd = yy / K;
        let v = 0;
        for (const q of near) {
          const r = Math.hypot(xd - q[0], yd - q[1]) / q[2];
          if (r < 1) v = Math.max(v, 1 - r);
        }
        if (v > 0 && rnd() < v * 0.55) px[p] *= 0.45;
      }
    z.putImageData(im, 0, 0);
    PL.push(c);

    const G: Glyph[] = [];
    const run = (text: string, X: number) => {
      z.font = m.f;
      let q = "";
      for (const ch of letters(text)) {
        q += ch;
        G.push({ c: ch, s, x: X + z.measureText(q).width - z.measureText(ch).width, y });
      }
    };
    run(m.A, x + m.a.l);
    if (m.B) G.push({ c: m.B, s, x: xb + m.b.l, y: y + (SI ? s * 0.05 : 0), hand: true });
    if (m.D) run(m.D, xb + m.b.w - m.o2 + m.d.l);
    return G;
  }

  // The second name always ends where the flower starts; if both don't fit in height, both shrink together.
  const up = SI ? 1.0 : 0.72,
    gap = SI ? 150 : 124;
  const y2 = wide ? BX.y : SI ? 866 : 886;
  const TOP = wide ? BX.t : SI ? 300 : 338;
  const w1 = (100 * BX.w) / layoutOf(N1, 100).w,
    w2 = (100 * BX.w) / layoutOf(N2, 100).w;
  let cap = wide ? 640 : 390;
  let s1 = 0,
    s2 = 0,
    top0 = 0;
  for (; cap > 120; cap -= 2) {
    s1 = Math.min(cap, w1);
    s2 = Math.min(cap, w2);
    top0 = Math.round(y2 - gap - up * s2 - (SI ? s1 * 0.16 : 0));
    if (top0 - up * s1 >= TOP) break;
  }
  if (SI)
    for (cap = wide ? 640 : 390; cap > 120; cap -= 2) {
      s1 = Math.min(cap, w1);
      s2 = Math.min(cap, w2);
      const a = ink(N1, FB(s1)),
        b = ink(N2, FB(s2));
      top0 = Math.round(y2 - b.u - a.d - 26);
      if (top0 - a.u >= (wide ? 262 : 276)) break;
    }
  const END = [name(N1, top0, BX.w, cap), name(N2, y2, BX.w, cap)];
  const RX = (wide ? 1700 : 1040) + half;

  // The "&" that is written across the names, drawn into an off-screen layer and wiped in.
  const OFF = document.createElement("canvas");
  OFF.width = CW;
  OFF.height = CH;
  const og = OFF.getContext("2d")!;
  function drawAmp(p: number) {
    if (p <= 0) return;
    og.setTransform(1, 0, 0, 1, 0, 0);
    og.globalCompositeOperation = "source-over";
    og.clearRect(0, 0, CW, CH);
    og.setTransform(K, 0, 0, K, 0, 0);
    if (SH) {
      og.fillStyle = PC;
      og.font = `700 90px ${HANKEN}`;
      if (!SI) og.fillText("&", BX.x, top0 + 94);
      else {
        og.fillStyle = HC;
        const S = Math.min(wide ? 620 : 420, s1 * 1.7),
          k = ink("&", `${S}px ${LUX}`);
        og.font = `${S}px ${LUX}`;
        og.fillText("&", RX - k.w + k.l, top0 + (k.u - k.d) / 2 - s1 * 0.1);
      }
    } else {
      // nothing in common: the & becomes the handwritten letter, big, across both names
      let S = wide ? 760 : 640,
        k = ink("&", `${S}px ${LUX}`),
        cy = (top0 + y2 - up * s2) / 2;
      // one long and one short name: a slightly smaller & moves into the free space beside the short one
      const far = [layoutOf(N1, s1).w, layoutOf(N2, s2).w].map((w) => BX.x + w > RX - k.w);
      if (far[0] !== far[1]) {
        S *= 0.86;
        k = ink("&", `${S}px ${LUX}`);
        cy = far[0] ? y2 - up * s2 * 0.5 - (wide ? 0 : 44) : top0 - up * s1 * 0.5;
      }
      og.save();
      og.shadowColor = "#0b160ccc";
      og.shadowBlur = 30 * K;
      og.fillStyle = og.strokeStyle = HC;
      og.lineWidth = 9;
      og.lineJoin = "round";
      og.font = `${S}px ${LUX}`;
      const X = RX - k.w + k.l,
        Y = cy + (k.u - k.d) / 2;
      og.fillText("&", X, Y);
      og.shadowBlur = 0;
      og.strokeText("&", X, Y);
      og.restore();
    }
    if (p < 1)
      cut(og, SH && !SI ? BX.x - 26 : RX - 480, SH && !SI ? BX.x + 134 : RX + 40, p, K, CW, CH);
    ng.setTransform(1, 0, 0, 1, 0, 0);
    ng.drawImage(OFF, 0, 0);
  }

  const say = !SH
    ? "Two names, one very big &."
    : `They already share ${"aefhilmnorsx".includes(SH[2]) ? "an" : "a"} ${SH[2].toUpperCase()}.`;
  sharedText.textContent = say;
  sharedEl.style.display = SI ? "none" : "";
  if (!wide) sharedEl.style.top = `${y2 / D + 22}px`;

  // Closed cover: the two names cross at the letter they share, like a crossword.
  const ST: Glyph[][] = [];
  let bigAmp: { s: number; x: number; y: number } | null = null;
  const box = wide
    ? { x: 260, w: 2360 + grow, y: 96, h: 1360 + drop }
    : { x: 66, w: 993 + grow, y: 300, h: 1590 + drop };
  const gp = 0.15;
  const L2 = letters(N2);
  const zc = document.createElement("canvas").getContext("2d")!;
  if (SH) {
    const j = SH[1];
    const U = (c: string, hand: boolean) => ink(c, hand ? FH(100) : FB(100));
    const v = L2.map((c, k) => U(c, k === j));
    const tot = v.reduce((a, b) => a + (b.u + b.d), 0) + gp * 100 * (L2.length - 1);
    const m1 = layoutOf(N1, 100);
    // how far the row and the column stick out of each other
    const upTo = v.slice(0, j).reduce((a, b) => a + b.u + b.d + gp * 100, 0);
    const s = Math.min((100 * box.w) / m1.w, (100 * box.h) / tot, wide ? 330 : 400),
      k = s / 100;
    const x0 = box.x + (box.w - m1.w * k) / 2,
      yT = box.y + (box.h - tot * k) / 2;
    const m = layoutOf(N1, s),
      xb = x0 + m.a.w - m.o1,
      cx = xb + m.b.w / 2,
      yR = yT + (upTo + v[j]!.u) * k;
    const row: Glyph[] = [];
    const run = (text: string, X: number) => {
      zc.font = m.f;
      let q = "";
      for (const ch of letters(text)) {
        q += ch;
        row.push({ c: ch, s, x: X + zc.measureText(q).width - zc.measureText(ch).width, y: yR });
      }
    };
    run(m.A, x0 + m.a.l);
    row.push({ c: m.B, s, x: xb + m.b.l, y: yR, hand: true });
    if (m.D) run(m.D, xb + m.b.w - m.o2 + m.d.l);
    let y = yT;
    const col = L2.map((c, n) => {
      const q = v[n]!;
      y += q.u * k;
      const r: Glyph = {
        c,
        s,
        x: n === j ? xb + m.b.l : cx - (q.w * k) / 2 + q.l * k,
        y,
        hand: n === j,
      };
      y += (q.d + gp * 100) * k;
      return r;
    });
    ST.push(row, col);
  } else {
    const s = Math.min(
      (100 * box.w * 0.94) / Math.max(ink(N1, FB(100)).w, ink(N2, FB(100)).w),
      wide ? 300 : 260,
    );
    const mid = box.y + box.h / 2;
    [N1, N2].forEach((t, n) => {
      const kk = ink(t, FB(s)),
        X = box.x + (box.w - kk.w) / 2 + kk.l;
      const y = n ? mid + s * 1.45 : mid - s * 0.75;
      const a: Glyph[] = [];
      zc.font = FB(s);
      let q = "";
      for (const ch of letters(t)) {
        q += ch;
        a.push({ c: ch, s, x: X + zc.measureText(q).width - zc.measureText(ch).width, y });
      }
      ST.push(a);
    });
    bigAmp = { s: s * 1.35, x: box.x + box.w / 2, y: mid };
  }

  const PC_ = PC;
  // The cover's letters fly to where they sit in the names, the handwritten one last.
  function fly(t: number, al: number, still: boolean) {
    for (const hand of [false, true])
      for (const n of [1, 0]) {
        const A = ST[n]!,
          B = END[n]!;
        A.forEach((o, i) => {
          if (!!o.hand !== hand) return;
          const e = B[i]!;
          const p = still ? 1 : io(sg(t, 0.05 + i * 0.05 + n * 0.12, 1.35 + i * 0.05 + n * 0.12));
          const s = lerp(o.s, e.s, p),
            x = lerp(o.x, e.x, p);
          const y = lerp(o.y, e.y, p) - Math.sin(Math.PI * p) * (n ? -1 : 1) * 40;
          if (!hand && al <= 0) return;
          ng.save();
          if (!hand) ng.globalAlpha = al;
          else {
            ng.shadowColor = "#0b160caa";
            ng.shadowBlur = 18 * K;
          }
          ng.fillStyle = hand ? mixc(HC, HE, p) : PC_;
          ng.font = hand ? FH(s) : FB(s);
          if (hand && SI) ng.transform(1, 0, -0.13 * p, 1, 0.13 * p * (y - s * 0.3), 0);
          ng.fillText(o.c, x, y);
          ng.restore();
        });
      }
  }

  return (T, still) => {
    const t = still ? 1e4 : T - OPEN;
    garden.style.filter = still
      ? ""
      : `brightness(${0.62 + 0.38 * io(sg(t, 0, 1.4)) + 0.05 * Math.sin(t * 0.9) * sg(t, 2, 3)})`;
    garden.style.transform = still ? "" : "scale(1.02)";
    const a = 1 - oc(sg(t, 0.1, 2));
    const sw = still ? 0 : Math.sin(T * 1.25) * 0.8 + Math.sin(T * 2.1) * 0.3;
    const sk = wide ? 0.3 : 0.55;
    sway.style.transform = `translateY(${a * (wide ? 150 : 100)}px) skewX(${sw * sk}deg)`;
    sway.style.filter = `drop-shadow(0 -1px 5px #0b160cb0) brightness(${1 - a * 0.4})`;
    const b = 1 - io(sg(t, 0.5, 2.6)),
      o = sg(t, 1.6, 3.1);
    tilt.style.transform = `translateY(${b * (wide ? 860 : 640)}px) rotate(${sw * 0.75 + b * 4 + (o < 1 ? Math.sin(o * Math.PI) * -1.4 : 0)}deg)`;
    const k = 0.42 + 0.58 * back(o),
      kx = 0.24 + 0.76 * back(o);
    head.style.transform =
      o >= 1
        ? `rotate(${still ? 0 : Math.sin(T * 1.25 - 0.5) * 0.9}deg)`
        : `rotate(${(1 - o) * -7}deg) scale(${kx},${k})`;

    ng.setTransform(1, 0, 0, 1, 0, 0);
    ng.clearRect(0, 0, CW, CH);
    const gn = still ? 1 : sg(t, 1.5, 2.1);
    if (gn > 0) {
      ng.globalAlpha = gn;
      for (const c of PL) ng.drawImage(c, 0, 0);
      ng.globalAlpha = 1;
    }
    ng.setTransform(K, 0, 0, K, 0, 0);
    fly(t, 1 - gn, still);
    if (bigAmp && t < 0.8) {
      const q = bigAmp;
      const kk = ink("&", `${q.s}px ${LUX}`);
      ng.globalAlpha = 1 - io(sg(t, 0, 0.6));
      ng.fillStyle = HC;
      ng.font = `${q.s}px ${LUX}`;
      ng.fillText("&", q.x - kk.w / 2 + kk.l, q.y + (kk.u - kk.d) / 2);
      ng.globalAlpha = 1;
    }
    drawAmp(io(sg(t, SH ? 1.7 : 2.2, SH ? 2.3 : 3.3)));
    cover.style.opacity = String(1 - sg(t, 0, 0.5));

    dc.setTransform(1, 0, 0, 1, 0, 0);
    dc.clearRect(0, 0, CW, CH);
    if (!still) {
      dc.scale(DS, DS);
      for (const d of DUST) {
        const y = (((d.y - T * 0.022 * d.s) % 1) + 1) % 1;
        const x = d.x * VW + Math.sin(T * 0.7 * d.s + d.y * 9) * 14;
        const z = 0.5 + 0.5 * Math.sin(T * 1.6 * d.s + d.x * 20);
        dc.globalAlpha = 0.55 * z * (0.35 + 0.65 * sg(t, 0.4, 2)) * (1 - y * 0.5);
        dc.fillStyle = "#fff3a8";
        dc.shadowColor = "#fff3a8";
        dc.shadowBlur = 6 * K;
        dc.beginPath();
        dc.arc(x, y * VH * 0.89, d.r * (wide ? 1.4 : 1), 0, 7);
        dc.fill();
      }
    }
    fadeIns(inn, t, still);
  };
}
