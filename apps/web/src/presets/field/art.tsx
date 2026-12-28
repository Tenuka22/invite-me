import { Fragment, type ReactNode } from "react";

import { type Design, GENERAL_SANS, OPEN, SethunGuestPage, TALL, type Words } from "../sethun/card";
import {
  cl,
  loaded,
  fadeIns,
  fit,
  fontsReady,
  ink,
  io,
  oc,
  paint,
  type Pt,
  type Rgb,
  ribbon,
  sg,
  silk,
  svg,
} from "../sethun/kit";
import type { GuestPageProps } from "../types";
import couple from "./layers/couple.webp";
import fieldBg from "./layers/field_bg.webp";
import fieldFg from "./layers/field_fg.webp";
import fieldLeaves from "./layers/field_leaves.webp";
import fieldTree from "./layers/field_tree.webp";
import grain from "./layers/grain.webp";
import wideBg from "./layers/wide_bg.webp";
import wideFg from "./layers/wide_fg.webp";
import wideLeaves from "./layers/wide_leaves.webp";
import wideTree from "./layers/wide_tree.webp";
import "./field.css";
import { together } from "../sethun/quads";
import { veil } from "./veil";

/*
 * FIELD, by Sethun. A couple runs through a field, and the ribbon in the groom's hand flies through the tree and
 * writes the "&" between their names. A port of his demo, kept one to one: every number below is his.
 */

/** Luxurious Script, for the names. Canvas font strings need the family quoted. */
const LUX = '"Field Lux"';

/**
 * The card is drawn for a 375x812 phone or a 1440x900 desktop. Any box is filled by the photo layers at one scale
 * `k` that covers its width. Extra height is sky above the photo, pinned to the bottom, or else the photo is cropped
 * evenly around the names and the ribbon. The tree, ribbon, names and couple register with the photo, so they use the
 * same `k` and `oy`. At the design sizes `k` is 1 and `oy` is 0.
 */
function sceneOf({ wide, VW, VH }: { wide: boolean; VW: number; VH: number }) {
  const DW = wide ? 1440 : 375;
  const DH = wide ? 900 : 812;
  const k = VW / DW;
  const H = DH * k;
  // A tablet-shaped box takes the computer scene with large text under it, so the scene is raised to make room.
  const tall = wide && VH >= TALL;
  const oy =
    H <= VH
      ? VH - H - (tall ? 300 : 0)
      : Math.max(VH - H, Math.min(0, VH / 2 - (wide ? 440 : 350) * k));
  return { DW, DH, k, oy, tall };
}

/** Lines with a break between each, leaving out the blank ones. */
function lines(parts: ReactNode[]) {
  const shown = parts.filter((p) => p !== null && p !== false && p !== "");
  return shown.map((p, i) => (
    <Fragment key={i}>
      {i ? <br /> : null}
      {p}
    </Fragment>
  ));
}

/** "Mr. & Mrs." over "Perera": the last word gets a line of its own, as the card sets the parents. */
function lastOnItsOwn(name: string) {
  const at = name.lastIndexOf(" ");
  return at < 0 ? name : lines([name.slice(0, at), name.slice(at + 1)]);
}

/** "together" over "with". */
function splitInTwo(text: string) {
  const words = text.split(" ");
  if (words.length < 2) return text;
  const half = Math.ceil(words.length / 2);
  return lines([words.slice(0, half).join(" "), words.slice(half).join(" ")]);
}

function Venue({ words, offset }: { words: Words; offset: number }) {
  const { venue, city, map } = words;
  if (!venue && !city) return null;
  const name = venue ? <u style={{ textUnderlineOffset: offset }}>{venue}</u> : null;
  return (
    <>
      {name && map ? (
        <a href={map} target="_blank" rel="noopener noreferrer" title="Open in Google Maps">
          {name}
        </a>
      ) : (
        name
      )}
      {city ? (venue ? `, ${city}` : city) : null}
    </>
  );
}

/** "Silva Family, 4 seats" over "Hall B, table 4". */
function guestLines(words: Words) {
  return [
    words.guest ? (words.seats ? `${words.guest}, ${words.seats}` : words.guest) : "",
    words.seatLabel,
  ];
}

function Hosts({
  words,
  wide,
  VW,
  tall,
}: {
  words: Words;
  wide: boolean;
  VW: number;
  tall: boolean;
}) {
  const { hosts, connector } = words;
  const top = wide ? 34 : 26;
  const height = tall ? 44 : wide ? 24 : 34;
  if (hosts.length === 1)
    return (
      <div
        className="abs m"
        data-in="3.3"
        data-fit
        style={{
          left: wide ? 48 : 22,
          top,
          width: wide ? VW - 96 : VW - 44,
          height,
          textAlign: "center",
          whiteSpace: "nowrap",
        }}
      >
        {wide ? hosts[0] : lastOnItsOwn(hosts[0]!)}
      </div>
    );
  if (hosts.length !== 2) return null;
  const side = wide ? 540 : 130;
  return (
    <>
      <div
        className="abs m"
        data-in="3.3"
        data-fit
        style={{ left: wide ? 48 : 22, top, width: side, height, whiteSpace: "nowrap" }}
      >
        {wide ? hosts[0] : lastOnItsOwn(hosts[0]!)}
      </div>
      {connector ? (
        <div
          className="abs m n"
          data-in="3.4"
          data-fit
          style={{
            left: VW / 2 - (wide ? 100 : 33.5),
            top,
            width: wide ? 200 : 67,
            height,
            textAlign: "center",
            whiteSpace: "nowrap",
          }}
        >
          {wide ? connector : splitInTwo(connector)}
        </div>
      ) : null}
      <div
        className="abs m"
        data-in="3.5"
        data-fit
        style={{
          right: wide ? 48 : 22,
          top,
          width: side,
          height,
          textAlign: "right",
          whiteSpace: "nowrap",
        }}
      >
        {wide ? hosts[1] : lastOnItsOwn(hosts[1]!)}
      </div>
    </>
  );
}

function render({ layout: { wide, VW, VH }, words, buttons }: Parameters<Design["render"]>[0]) {
  const request = words.hosts.length
    ? words.request
    : words.request.charAt(0).toUpperCase() + words.request.slice(1);
  const events = words.events.slice(0, 2);
  const { DH, k, oy, tall } = sceneOf({ wide, VW, VH });
  // The photo layers: full width, at the scene's scale, with any sky or crop above.
  const fade = oy > 0 ? "linear-gradient(#0000, #000 140px)" : undefined;
  const photo = {
    left: 0,
    top: oy,
    width: VW,
    height: DH * k,
    maskImage: fade,
    WebkitMaskImage: fade,
  };
  // Things pinned to the bottom keep their distance from it. Extra width shifts the phone's details to the right
  // margin and centres the desktop's time and venue.
  const down = VH - DH;
  const shift = wide ? (VW - 1440) / 2 : VW - 375;
  return (
    <>
      <div className="abs f" data-el="scene" aria-hidden>
        <img
          className="abs"
          data-el="bg"
          src={wide ? wideBg : fieldBg}
          alt=""
          draggable={false}
          style={photo}
        />
        <svg className="abs f" data-el="A1" />
        <svg className="abs f" data-el="A2" />
        <canvas className="abs f" data-el="R1" />
        <img
          className="abs"
          data-el="tree"
          src={wide ? wideTree : fieldTree}
          alt=""
          draggable={false}
          style={photo}
        />
        <canvas className="abs" data-el="cp" />
        <canvas
          className="abs f"
          data-el="R2"
          style={{ filter: "drop-shadow(0 5px 4px #3a160070)" }}
        />
        <img
          className="abs"
          data-el="lv"
          src={wide ? wideLeaves : fieldLeaves}
          alt=""
          draggable={false}
          style={photo}
        />
        <img
          className="abs fd-fg"
          data-el="fg"
          src={wide ? wideFg : fieldFg}
          alt=""
          draggable={false}
          style={photo}
        />
        <canvas className="abs f" data-el="PT" />
        <div
          className="abs f"
          data-el="dk"
          style={{
            background: tall
              ? `linear-gradient(#0000 ${VH - 520}px,#2a1504b8 ${VH - 400}px,#1c0d02 ${VH - 305}px)`
              : wide
                ? "linear-gradient(#0000 72%,#2a1504b8 84%,#1c0d02ee 100%)"
                : "linear-gradient(#0000 70%,#2a1504c4 82%,#1c0d02f0 100%)",
          }}
        />
      </div>

      <Hosts words={words} wide={wide} VW={VW} tall={tall} />
      {tall ? (
        <>
          <div
            className="abs m n"
            data-in="3.7"
            data-fit
            style={{ left: 48, top: 108, width: VW - 96, height: 84, textAlign: "center" }}
          >
            {request} {words.occasion}
          </div>
          <div
            className="abs d l"
            data-in="5.2"
            data-fit
            style={{ left: 48, top: VH - 390, width: VW - 96, height: 72, whiteSpace: "nowrap" }}
          >
            {words.dateLine}
          </div>
          <div
            className="abs m l"
            data-in="5.4"
            data-fit
            style={{ left: 48, top: VH - 290, width: 600, height: 150, whiteSpace: "nowrap" }}
          >
            {lines([
              words.time,
              ...events.map((e, i) => (
                <span key={i} className="n">
                  {[e.label, e.time].filter(Boolean).join(" at ")}
                </span>
              )),
            ])}
          </div>
          <div
            className="abs m l"
            data-in="5.5"
            data-fit
            style={{
              right: 48,
              top: VH - 290,
              width: VW - 720,
              height: 150,
              textAlign: "right",
              whiteSpace: "nowrap",
            }}
          >
            {lines([
              <Venue key="venue" words={words} offset={6} />,
              ...guestLines(words).map((l) => l && <span className="n">{l}</span>),
            ])}
          </div>
        </>
      ) : wide ? (
        <>
          <div
            className="abs m n"
            data-in="3.7"
            data-fit
            style={{
              left: 48,
              top: 64,
              width: VW - 96,
              height: 24,
              textAlign: "center",
              whiteSpace: "nowrap",
            }}
          >
            {request} {words.occasion}
          </div>
          <div
            className="abs d l"
            data-in="5.2"
            data-fit
            style={{ left: 48, top: 783 + down, width: 400, height: 86, whiteSpace: "nowrap" }}
          >
            {words.weekday}
            <br />
            {words.day} {words.month} {words.year}
          </div>
          <div
            className="abs m l"
            data-in="5.4"
            data-fit
            style={{
              left: 462 + shift,
              top: 790 + down,
              width: 236,
              height: 100,
              whiteSpace: "nowrap",
            }}
          >
            {lines([
              words.time,
              ...events.map((e, i) => (
                <span key={i} className="n">
                  {e.time ? lines([e.label, `at ${e.time}`]) : e.label}
                </span>
              )),
            ])}
          </div>
          <div
            className="abs m l"
            data-in="5.5"
            data-fit
            style={{
              left: 712 + shift,
              top: 790 + down,
              width: 360,
              height: 100,
              whiteSpace: "nowrap",
            }}
          >
            {lines([
              <Venue key="venue" words={words} offset={4} />,
              ...guestLines(words).map((l) => l && <span className="n">{l}</span>),
            ])}
          </div>
        </>
      ) : (
        <>
          <div
            className="abs m n"
            data-in="3.7"
            data-fit
            style={{
              left: 12,
              top: 76,
              width: VW - 24,
              height: 34,
              textAlign: "center",
              whiteSpace: "nowrap",
            }}
          >
            {lines([request, words.occasion])}
          </div>
          <div
            className="abs d l"
            data-in="5.2"
            data-fit
            style={{ left: 22, top: 636 + down, width: 172, height: 92, whiteSpace: "nowrap" }}
          >
            {words.weekday}
            <br />
            {words.day} {words.month}
            <br />
            {words.year}
          </div>
          <div
            className="abs m l"
            data-in="5.4"
            data-fit
            style={{
              left: 200 + shift,
              top: 639 + down,
              width: 167,
              height: 96,
              whiteSpace: "nowrap",
            }}
          >
            {lines([
              words.time,
              ...events.map((e) => (
                <span className="n">{[e.label, e.time].filter(Boolean).join(" ")}</span>
              )),
              <Venue key="venue" words={words} offset={3} />,
              ...guestLines(words).map((l) => l && <span className="n">{l}</span>),
            ])}
          </div>
        </>
      )}

      <button {...buttons.cta} className="abs btn" data-in="5.7" data-pop="" />
      {buttons.table ? <button {...buttons.table} className="abs i table" data-in="5.85" data-pop="" /> : null}
      <button {...buttons.info} className="abs i" data-in="5.85" data-pop="">
        i
      </button>

      <div className="abs f" data-el="cov" aria-hidden>
        <svg className="abs f" data-el="CN" />
        <div className="abs cd" style={{ top: (wide ? 800 : 690) + down }}>
          {words.dateLine}
        </div>
      </div>
      <canvas
        className="abs f"
        data-el="BW"
        style={{ filter: "drop-shadow(0 6px 7px #3a160066)" }}
        aria-hidden
      />
      <div className="sx-grain" style={{ backgroundImage: `url(${grain})` }} />
    </>
  );
}

const G: Rgb[] = [
  [186, 84, 10],
  [244, 150, 34],
  [255, 222, 140],
];
const K: Rgb[] = [
  [112, 40, 6],
  [178, 78, 10],
  [226, 128, 30],
];
const COL: [Rgb, Rgb] = [
  [190, 86, 10],
  [255, 206, 104],
];
/** The bow's inner loop, a shade darker. */
const K_DARK: Rgb[] = K.map(([r, g, b]) => [r * 0.86, g * 0.86, b * 0.86]);

/** A few leaves that fall from the tree once the card is open. */
const LEAVES = [...Array(11)].map((_, i) => ({
  x: 0.45 + ((i * 0.618) % 1) * 0.6,
  y: 0.36 + ((i * 0.37) % 1) * 0.14,
  s: 0.7 + ((i * 0.71) % 1) * 0.6,
  d: 3.6 + i * 0.52,
  r: i * 1.7,
}));

/** Shows the part of an element left of a soft edge that sweeps right; the names are written in with it. */
function wipe(el: Element & ElementCSSInlineStyle, x0: number, w: number, p: number) {
  const m =
    p >= 1
      ? "none"
      : `linear-gradient(100deg,#000 ${x0 - w * 0.25 + p * w * 1.5}px,#0000 ${x0 - w * 0.25 + p * w * 1.5 + w * 0.22}px)`;
  el.style.setProperty("-webkit-mask", m);
  el.style.setProperty("mask", m);
  el.style.opacity = p <= 0 ? "0" : "1";
}

/**
 * Setting a canvas's size wipes it, even to the size it has. The card is built again when a font arrives late, and what
 * is on screen has to stay there until the next frame is drawn.
 */
function resize(canvas: HTMLCanvasElement, width: number, height: number) {
  const w = Math.round(width);
  const h = Math.round(height);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
}

async function build({ root, el, layout, words }: Parameters<Design["build"]>[0]) {
  const { wide: WIDE, VW, VH, DS } = layout;
  const { DH, k, oy } = sceneOf(layout);
  // The cover and the bow sit in the middle of any extra height.
  const dyC = (VH - DH) / 2;
  const [N1, N2] = words.names;
  const scene = el("scene");
  const [bg, tree, lv, fg] = (["bg", "tree", "lv", "fg"] as const).map((n) =>
    el<HTMLImageElement>(n),
  );
  const [A1, A2, CN] = (["A1", "A2", "CN"] as const).map((n) => el<SVGSVGElement>(n));
  const [R1, R2, PT, BW, cp] = (["R1", "R2", "PT", "BW", "cp"] as const).map((n) =>
    el<HTMLCanvasElement>(n),
  );
  const dk = el("dk");
  const cov = el("cov");
  const cim = new Image();
  cim.src = couple;
  for (const c of [R1!, R2!, PT!, BW!]) {
    resize(c, VW * DS, VH * DS);
  }
  // The names and the ribbon are drawn in design units; this maps them onto the photo.
  for (const s of [A1!, A2!]) s.setAttribute("viewBox", `0 ${-oy / k} ${VW / k} ${VH / k}`);
  CN!.setAttribute("viewBox", `0 0 ${VW} ${VH}`);
  const camera = (g: CanvasRenderingContext2D) => g.setTransform(k * DS, 0, 0, k * DS, 0, oy * DS);

  await Promise.all([
    fontsReady([
      `20px ${LUX}`,
      "600 20px General Sans,sans-serif",
      "500 20px General Sans,sans-serif",
    ]),
    loaded([bg!, tree!, lv!, fg!, cim]),
  ]);

  const T = (t: string, x: number, y: number, s: number) =>
    svg("text", { x, y, "font-family": "Field Lux", "font-size": s, "stroke-width": s * 0.014 }, t);
  const GR = (...texts: SVGElement[]) =>
    svg("g", { fill: "#12414f", stroke: "#12414f", "stroke-linejoin": "round" }, ...texts);
  const at = (s: number) => `${s}px ${LUX}`;

  // Where the & sits and its size, the couple's box, and the ribbon's way in and out of the tree.
  let ax: number,
    ay: number,
    u: number,
    CP: [number, number, number, number],
    lead: Pt[],
    tail: Pt[],
    B1: [number, number],
    B2: [number, number];
  if (!WIDE) {
    let s1 = fit(N1, LUX, 334, 178);
    const s2 = fit(N2, LUX, 288, 160);
    const k2 = ink(N2, at(s2));
    // The tree may hide at most about 40% of a small letter.
    const y2 = Math.min(326, 306 + 0.42 * ink("e", at(s2)).u);
    const y1 = y2 - Math.max(100, Math.min(118, k2.u + 18));
    let k1 = ink(N1, at(s1));
    while (y1 - k1.u < 113) {
      s1 -= 2;
      k1 = ink(N1, at(s1));
    }
    A1!.replaceChildren(GR(T(N1, 20 + k1.l, y1, s1)));
    A2!.replaceChildren(GR(T(N2, 360 - k2.w + k2.l, y2, s2)));
    B1 = [16, 360];
    B2 = [66, 366];
    ax = 13;
    ay = y2 - 76;
    u = 0.7;
    CP = [0, 384, 233.3, 311];
    lead = [
      [ax + 112, ay + 86, 3],
      [150, 366, 5],
      [205, 394, 5],
    ];
    tail = [
      [237, 408, 10],
      [258, 416, 10],
      [288, 428, 11],
      [322, 452, 11],
      [334, 482, 11],
      [312, 503, 11],
      [278, 506, 11],
      [250, 520, 9],
      [226, 541, 5],
      [206, 551, 2.4],
    ];
  } else {
    const gap = 176;
    let s = Math.min(300, (100 * (1344 - gap)) / (ink(N1, at(100)).w + ink(N2, at(100)).w));
    let k1 = ink(N1, at(s));
    let k2 = ink(N2, at(s));
    // Further right the tree is taller, so the names and the & move up there and stay readable.
    const hi = () => cl(((1440 + k1.w - k2.w - gap) / 2 + 18 - 640) / 130);
    const y = () => Math.min(322, 268 + 0.42 * ink("e", at(s)).u) - hi() * 26;
    for (; ; s -= 2) {
      k1 = ink(N1, at(s));
      k2 = ink(N2, at(s));
      if (y() - Math.max(k1.u, k2.u) >= 104) break;
    }
    const x0 = (1440 - (k1.w + k2.w + gap)) / 2;
    const Y = y();
    A1!.replaceChildren(GR(T(N1, x0 + k1.l, Y, s)));
    A2!.replaceChildren(GR(T(N2, x0 + k1.w + gap + k2.l, Y, s)));
    B1 = [x0, x0 + k1.w];
    B2 = [x0 + k1.w + gap, x0 + k1.w + gap + k2.w];
    ax = x0 + k1.w + 18;
    u = 1.36;
    ay = Y - 126 - hi() * 44;
    CP = [0, 372, 352, 469.8];
    const c = cl((ax - 780) / 150);
    lead = [
      [ax + 176 - 16 * c, ay + 150 + 20 * c, 6],
      [ax + 236 - 90 * c, ay + 190 + 20 * c, 9],
      [900, 500, 9],
    ];
    tail = [
      [948, 508, 16],
      [990, 522, 17],
      [1046, 552, 18],
      [1088, 604, 18],
      [1066, 650, 18],
      [980, 668, 18],
      [850, 640, 18],
      [700, 612, 17],
      [550, 634, 14],
      [420, 650, 8],
      [313, 626, 4],
    ];
  }
  const W = (p: [number, number], w: number): Pt => [ax + p[0] * u, ay + p[1] * u, (w * u) / 0.7];
  // The "&" the ribbon writes, then its way to the tree.
  const amp = [
    W([112, 50], 1.2),
    W([97, 70], 2.2),
    W([68, 95], 3.4),
    W([36, 108], 3),
    W([9, 93], 4.6),
    W([9, 68], 4.4),
    W([30, 47], 2.6),
    W([54, 29], 1.8),
    W([60, 11], 3),
    W([47, 0], 2.6),
    W([33, 9], 3.6),
    W([36, 29], 4.6),
    W([54, 56], 5.4),
    W([78, 84], 5),
    W([104, 108], 3.4),
  ];
  const P = [...amp, ...lead];
  const TR = [-0.16, -0.05, 0.12, 0.42, 0.72, 1, 1.4, 1.82, 2.05, 2.2];

  // The couple is on a canvas, so the veil can move in the wind.
  const [cx, cy, cw, ch] = CP;
  const cwS = cw * k;
  const chS = ch * k;
  resize(cp!, cwS * DS, chS * DS);
  // One by one: a card built again while the couple run in must not show them at rest for a frame.
  Object.assign(cp!.style, { left: `${cx * k}px`, top: `${cy * k + oy}px`, width: `${cwS}px`, height: `${chS}px`, transformOrigin: "45% 100%" });
  const drawVeil = veil(cp!, cim);

  // The closed cover: names, a bow, the date.
  {
    const z = WIDE ? 1.75 : 1;
    const s = Math.min(fit(N1, LUX, 286 * z, 104 * z), fit(N2, LUX, 286 * z, 104 * z));
    const a = ink(N1, at(s));
    const b = ink(N2, at(s));
    const c = ink("&", at(s * 0.62));
    const mx = VW / 2;
    const yb = (WIDE ? 196 : 206) + dyC;
    const L = s * 0.86;
    CN!.replaceChildren(
      GR(
        T(N1, mx - a.w / 2 + a.l, yb, s),
        T("&", mx - c.w / 2 + c.l, yb + L * 0.78, s * 0.62),
        T(N2, mx - b.w / 2 + b.l, yb + L * 1.62, s),
      ),
    );
  }
  const BY = (WIDE ? 560 : 486) + dyC;
  const BZ = WIDE ? 1.7 : 1;
  const bow = (p: number) => {
    const g = paint(BW!, DS);
    if (p >= 1) return;
    together(g, () => tie(g, p));
  };
  const tie = (g: CanvasRenderingContext2D, p: number) => {
    const mx = VW / 2;
    const q = 1 - io(cl(p / 0.45));
    const off = cl((p - 0.38) / 0.62) ** 2 * (VW * 0.62);
    for (const s of [-1, 1]) {
      g.save();
      g.translate(mx + s * off, BY);
      g.scale(s * BZ, BZ);
      const E = VW / 2 / BZ + 10;
      // The band.
      silk(
        g,
        [
          [0, 0, 9],
          [E * 0.3, 2, 10.5],
          [E * 0.65, -3, 10.5],
          [E, 2, 10],
        ],
        G,
        K,
        [0.06, -0.05, 0.08, -0.04],
      );
      if (q > 0.02) {
        g.scale(q, q);
        silk(
          g,
          [
            [2, 2, 5],
            [16, 34, 9],
            [34, 70, 10],
            [42, 112, 11],
          ],
          G,
          K,
          s > 0 ? [0.1, -0.1, 0.2, 0.05] : [0.05, 0.22, -0.1, 0.12],
        );
        silk(
          g,
          [
            [2, 2, 4],
            [34, 24, 11],
            [78, 24, 15],
            [100, -4, 15],
          ],
          K_DARK,
          K,
          [0, 0.1, 0.05, 0.12],
        );
        silk(
          g,
          [
            [100, -4, 15],
            [84, -34, 15],
            [42, -32, 12],
            [2, -2, 5],
          ],
          G,
          K,
          [0.14, 0.04, -0.08, 0.06],
        );
      }
      g.restore();
    }
    if (q > 0.02) {
      g.save();
      g.translate(mx, BY);
      g.scale(BZ * q, BZ * q);
      silk(
        g,
        [
          [-13, -1, 10],
          [-5, -1.5, 13],
          [5, -1.5, 13],
          [13, -1, 10],
        ],
        G,
        K,
        [0.1, 0, 0.02, -0.12],
      );
      g.restore();
    }
  };

  const inn = [...root.querySelectorAll<HTMLElement>("[data-in]")];
  const o1 = B1[1] - B1[0];
  const o2 = B2[1] - B2[0];

  // What each canvas last showed, so one that has not changed is left alone instead of drawn again every frame.
  let drawnBow = -1;
  let drawnAmp = -1;
  let leaves = false;

  return (t: number, still: boolean) => {
    const op = sg(t, OPEN, OPEN + 1.5);
    const bl = 1 - io(sg(t, OPEN + 0.25, OPEN + 1.5));
    scene.style.filter =
      bl > 0.002 ? `blur(${bl * (WIDE ? 17 : 11)}px) brightness(${1 + bl * 0.05})` : "none";
    scene.style.transform = `translate(${bl * (WIDE ? -258 : -50)}px,${bl * (WIDE ? 110 : 118)}px) scale(${1 + bl * (WIDE ? 0.44 : 0.36)})`;
    dk.style.opacity = String(1 - bl);
    cov.style.opacity = String(1 - io(sg(t, OPEN, OPEN + 0.7)));
    cov.style.transform = `translateY(${-io(sg(t, OPEN, OPEN + 0.8)) * 18}px)`;
    if (Math.min(op, 1) !== drawnBow) {
      drawnBow = Math.min(op, 1);
      bow(op);
    }
    // They run in, away from us.
    const r = sg(t, OPEN + 0.55, OPEN + 2.5);
    const e = 1 - oc(r);
    cp!.style.opacity = String(cl(r * 5));
    cp!.style.transform = `translate(${-e * cwS * 0.32}px,${e * chS * 0.42 - Math.abs(Math.sin(r * Math.PI * 5)) * chS * 0.018 * (1 - r)}px) scale(${1 + e * 0.55}) rotate(${Math.sin(r * Math.PI * 5) * 0.7 * (1 - r)}deg)`;
    drawVeil(still ? 0 : t, still ? 0 : 1);
    wipe(A1!, B1[0] * k, o1 * k, io(sg(t, 2.1, 3.3)));
    wipe(A2!, B2[0] * k, o2 * k, io(sg(t, 2.6, 3.9)));
    const pt = io(sg(t, 3.3, 4.3));
    const pa = sg(t, 4.2, 5.4);
    const wd = still ? 0 : 1;
    if (pa !== drawnAmp) {
      drawnAmp = pa;
      const a = paint(R1!, DS);
      camera(a);
      if (pa > 0) ribbon(a, P, COL, 1 - io(pa), 1);
    }
    // The ribbon sways for as long as the card is open: drawn on every frame, or it stutters.
    drawTail(t, pt, wd);
    fg!.style.transform = still
      ? ""
      : `skewX(${0.45 * Math.sin(t * 1.5) + 0.2 * Math.sin(t * 2.7)}deg)`;
    drawLeaves(t, still);
    fadeIns(inn, t, still);
  };

  function drawTail(t: number, pt: number, wd: number) {
    const q = paint(R2!, DS);
    camera(q);
    if (pt > 0) {
      const n = tail.length - 1;
      const z = WIDE ? 1.8 : 1;
      const TT = tail.map((p, i): Pt => {
        const v = Math.sin(Math.PI * Math.min(1, i / n)) * wd * z;
        return [
          p[0] + v * 2.4 * Math.sin(t * 1.7 - i * 0.75),
          p[1] + v * 4.2 * Math.sin(t * 2.1 - i * 0.9),
          p[2],
        ];
      });
      const TS = TR.map(
        (v, i) =>
          v + wd * 0.1 * Math.sin(t * 1.9 + i * 0.8) * Math.sin((Math.PI * i) / (TR.length - 1)),
      );
      // Half as many slices as the bow needs: along this long, gentle run they are still under a pixel or two apart.
      // Its free end is a point: cut square, it showed as a raw edge in flight and in the gaps of the tree.
      silk(q, TT, G, K, TS, 1 - pt, 1, 0.02, 0.24);
      // The ribbon is in shadow where it comes out of the tree.
      q.globalCompositeOperation = "source-atop";
      const [X, Y] = tail[0]!;
      const sh = q.createLinearGradient(X + 11 * z, Y, X + 59 * z, Y + 22 * z);
      sh.addColorStop(0, "#6b2404d0");
      sh.addColorStop(1, "#6b240400");
      q.fillStyle = sh;
      q.fillRect(X - 37 * z, Y - 28 * z, 110 * z, 80 * z);
    }
  }

  function drawLeaves(t: number, still: boolean) {
    const falling = !still && LEAVES.some((o) => t > o.d && t < o.d + 4.2);
    if (!falling && !leaves) return;
    leaves = falling;
    const l = paint(PT!, DS);
    if (falling)
      for (const o of LEAVES) {
        const p = (t - o.d) / 4.2;
        if (p <= 0 || p >= 1) continue;
        l.save();
        // Leaves fall from the tree, which sits at the scene's scale.
        l.translate(
          (o.x - p * 0.34) * VW + Math.sin(t * 2 + o.r) * 7,
          (o.y + p * 0.42) * DH * k + oy,
        );
        l.rotate(t * 1.6 + o.r);
        l.scale(
          o.s * (WIDE ? 1.5 : 1),
          o.s * (WIDE ? 1.5 : 1) * (0.35 + 0.65 * Math.abs(Math.cos(t * 2.3 + o.r))),
        );
        l.globalAlpha = Math.min(1, p * 8, (1 - p) * 5);
        l.fillStyle = o.r % 2 > 1 ? "#d9560f" : "#f08a24";
        l.beginPath();
        l.moveTo(-4, 0);
        l.quadraticCurveTo(0, -3.4, 4, 0);
        l.quadraticCurveTo(0, 3.4, -4, 0);
        l.fill();
        l.restore();
      }
  }
}

export const FIELD: Design = {
  id: "field",
  render,
  build,
  // The "i" button comes in at 5.85 s and takes 0.55 s.
  liveAt: 6.4,
  // The phone composition cannot fit a box as wide as a tablet; the computer scene with a sky above it can.
  wideFrom: 0.68,
  stylesheets: [GENERAL_SANS],
};

export function FieldGuestPage(props: GuestPageProps) {
  return <SethunGuestPage {...props} design={FIELD} />;
}
