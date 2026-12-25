import { type ReactNode } from "react";

import type { GuestPageProps } from "../types";
import {
  type Pt,
  back,
  cl,
  loaded,
  fadeIns,
  fit,
  fontsReady,
  ink,
  lerp,
  io,
  paint,
  ribbon,
  sg,
  spline,
  svg,
  SWAY_GAP,
} from "../sethun/kit";
import { type Design, GENERAL_SANS, OPEN, SethunGuestPage, type Words } from "../sethun/card";
import grain from "./layers/grain.webp";
import kiteBg from "./layers/kite_bg.webp";
import kiteFg from "./layers/kite_fg.webp";
import kiteSky from "./layers/kite_sky.webp";
import kwideBg from "./layers/kwide_bg.webp";
import kwideFg from "./layers/kwide_fg.webp";
import kwideSky from "./layers/kwide_sky.webp";
import kiteCouple from "./layers/kite_couple.webp";
import kiteImg from "./layers/kite.webp";
import "./kite.css";

/* The face name: the font-face in kite.css. Canvas font strings need the quoted form, SVG attributes the bare one. */
const FACE = '"Kite Gloock"';
const FAMILY = "Kite Gloock";
const INK = "#fff6e2";

/* The card's own clock runs 1.95 seconds ahead of the demo's `t` (the demo starts its timings from there). */
const CLOCK = 1.95;

/* A name set as SVG text at a position, in the card's ink. */
function nameText(text: string, x: number, y: number, size: number) {
  return svg("text", { x, y, fill: INK, "font-family": FAMILY, "font-size": size }, text);
}

/* Lines with breaks between them, skipping none: callers filter out the blank ones. */
function Lines({ items }: { items: ReactNode[] }) {
  return (
    <>
      {items.map((item, i) => (
        <span key={i} className="line">
          {i > 0 && <br />}
          {item}
        </span>
      ))}
    </>
  );
}

function venueNode(words: Words) {
  const venue = <u className="venue">{words.venue}</u>;
  if (!words.map) return venue;
  return (
    <a href={words.map} target="_blank" rel="noopener noreferrer">
      {venue}
    </a>
  );
}

/* The phone's details, left of the kite: time, events, venue, city, guests, seats. */
function phoneDetails(words: Words): ReactNode[] {
  const out: ReactNode[] = [];
  if (words.time) out.push(<b>{words.time}</b>);
  for (const e of words.events) out.push(`${e.label} at ${e.time}`);
  if (words.venue) out.push(<b>{venueNode(words)}</b>);
  if (words.city) out.push(words.city);
  const guest = [words.guest, words.seats].filter(Boolean).join(", ");
  if (guest) out.push(guest);
  if (words.seatLabel) out.push(words.seatLabel);
  return out;
}

/* The computer's first details block: the time and each event over two lines. */
function wideTimes(words: Words): ReactNode[] {
  const out: ReactNode[] = [];
  if (words.time) out.push(<b>{words.time}</b>);
  for (const e of words.events) {
    out.push(
      <>
        {e.label}
        <br />
        at {e.time}
      </>,
    );
  }
  return out;
}

/* The computer's second details block: the venue and city on one line, then the guests and seats. */
function wideVenue(words: Words): ReactNode[] {
  const out: ReactNode[] = [];
  if (words.venue) {
    out.push(
      <>
        <b>{venueNode(words)}</b>
        {words.city && `, ${words.city}`}
      </>,
    );
  } else if (words.city) {
    out.push(words.city);
  }
  const guest = [words.guest, words.seats].filter(Boolean).join(", ");
  if (guest) out.push(guest);
  if (words.seatLabel) out.push(words.seatLabel);
  return out;
}

export const KITE: Design = {
  id: "kite",
  liveAt: 6.95,
  stylesheets: [GENERAL_SANS],

  render({ layout, words, buttons }) {
    const wide = layout.wide;
    const sky = layout.wide || layout.VW > 420 ? kwideSky : kiteSky;
    // A box much wider than the phone design takes the landscape photo, which covers it without zooming in far.
    const landscape = wide || layout.VW > 420;
    const bg = landscape ? kwideBg : kiteBg;
    const fg = landscape ? kwideFg : kiteFg;
    // The photos cover the stage, keeping their shape, with their ground on the bottom edge. The plain sky above them
    // follows their top edge, so no seam shows while the scene slides up.
    const [pw, ph] = landscape ? [1440, 900] : [375, 812];
    const k = Math.max(layout.VW / pw, layout.VH / ph);
    const photo = {
      left: (layout.VW - pw * k) / 2,
      top: layout.VH - ph * k,
      width: pw * k,
      height: ph * k,
    };
    const [first, second] = words.hosts;
    const phoneRequest = words.request || words.occasion;

    return (
      <>
        <div className="abs f" data-el="scene">
          <div
            className="abs sky"
            data-el="sky"
            style={{
              backgroundImage: `url(${sky})`,
              backgroundSize: "100% 100%",
              left: photo.left,
              width: photo.width,
              right: "auto",
              top: photo.top - 1000,
            }}
          />
          <img className="abs f" data-el="bg" src={bg} alt="" aria-hidden style={photo} />
          <div className="abs f top-wash" data-el="top" />
        </div>
        <svg className="abs f" data-el="a1" aria-hidden />
        <svg className="abs f" data-el="a2" aria-hidden />
        <canvas className="abs f" data-el="r1" aria-hidden />
        {/* The part of the string that never moves, drawn once over the part that sways with the kite. */}
        <canvas className="abs f" data-el="r1s" aria-hidden />
        <div className="abs f" data-el="front">
          <div className="abs f dk" data-el="dk" />
          <img className="abs" data-el="cp" src={kiteCouple} alt="" aria-hidden />
          <img
            className="abs f"
            data-el="fg"
            src={fg}
            alt=""
            aria-hidden
            style={{ ...photo, transformOrigin: "50% 100%" }}
          />
          <div className="abs f dk2" data-el="dk2" />
        </div>
        <svg className="abs f" data-el="cn" aria-hidden />
        <canvas className="abs f" data-el="r2" aria-hidden />
        <img className="abs" data-el="kt" src={kiteImg} alt="" aria-hidden />

        {first !== undefined && (
          <div className="abs m hosts" data-in="3.7" data-fit="">
            <b>{first}</b>
            {second !== undefined && (
              <>
                <br />
                {words.connector && (
                  <>
                    {words.connector}
                    <br />
                  </>
                )}
                <b>{second}</b>
              </>
            )}
          </div>
        )}
        {phoneRequest && (
          <div className="abs m request" data-in="3.9" data-fit="">
            {[
              words.hosts.length
                ? words.request
                : words.request.charAt(0).toUpperCase() + words.request.slice(1),
              words.occasion,
            ]
              .filter(Boolean)
              .join(" ")}
          </div>
        )}

        {wide ? (
          <>
            <div className="abs d date" data-in="3.9" data-fit="">
              {words.weekday}
              <br />
              {words.day} {words.month} {words.year}
            </div>
            {wideTimes(words).length > 0 && (
              <div className="abs m details-a" data-in="4.15" data-fit="">
                <Lines items={wideTimes(words)} />
              </div>
            )}
            {wideVenue(words).length > 0 && (
              <div className="abs m details-b" data-in="4.25" data-fit="">
                <Lines items={wideVenue(words)} />
              </div>
            )}
          </>
        ) : (
          <>
            <div className="abs d date" data-in="3.9" data-fit="">
              {words.weekday}
              <br />
              {words.day} {words.month}
              <br />
              {words.year}
            </div>
            {phoneDetails(words).length > 0 && (
              <div className="abs m details" data-in="4.15" data-fit="">
                <Lines items={phoneDetails(words)} />
              </div>
            )}
          </>
        )}

        <button {...buttons.cta} className="abs btn" data-in="4.3" data-pop="" />
        <button {...buttons.info} className="abs i" data-in="4.45" data-pop="">
          i
        </button>
        <canvas className="abs f bow" data-el="r4" aria-hidden />
        <div className="abs cover-date" data-el="cd">
          {words.dateLine}
        </div>
        <div className="sx-grain" style={{ backgroundImage: `url(${grain})` }} />
      </>
    );
  },

  async build({ root, el, layout, words }) {
    const { wide, VW, VH, DS } = layout;
    const DW = wide ? 1440 : 375;
    const DH = wide ? 900 : 812;
    const ox = Math.floor((VW - DW) / 2);
    const oy = VH - DH;
    root.style.setProperty("--ox", `${ox}px`);
    root.style.setProperty("--oy", `${oy}px`);
    const Z = wide ? 1.7 : 1;
    const [N1, N2] = words.names;

    const R1 = el<HTMLCanvasElement>("r1");
    const R2 = el<HTMLCanvasElement>("r2");
    const R4 = el<HTMLCanvasElement>("r4");
    const A1 = el<SVGSVGElement>("a1");
    const A2 = el<SVGSVGElement>("a2");
    const CN = el<SVGSVGElement>("cn");
    const cp = el<HTMLImageElement>("cp");
    const kt = el<HTMLImageElement>("kt");
    const bg = el<HTMLImageElement>("bg");
    const fg = el<HTMLImageElement>("fg");
    const dk = el("dk");
    const dk2 = el("dk2");
    const scene = el("scene");
    const front = el("front");
    const cd = el("cd");
    const inn = [...root.querySelectorAll<HTMLElement>("[data-in]")];

    for (const c of [R1, R2, R4]) {
      c.width = VW * DS;
      c.height = VH * DS;
    }
    for (const s of [A1, A2, CN]) s.setAttribute("viewBox", `0 0 ${VW} ${VH}`);

    await fontsReady([`20px ${FACE}`, '600 20px "General Sans"', '500 20px "General Sans"']);
    await loaded([bg, fg, cp, kt]);

    // Place the names and the kite's flight points for this layout. Phone and computer use different numbers.
    let ax = 0;
    let ay = 0;
    let u = 1;
    let c = 1;
    let CX = 0;
    let CY = 0;
    let KW = 0;
    let KX = 0;
    let KY = 0;
    let K0: [number, number, number] = [0, 0, 1];
    let B: [readonly [number, number], readonly [number, number]];

    if (!wide) {
      const s1 = fit(N1, FACE, 331, 118);
      const s2 = fit(N2, FACE, 331, 118);
      const k1 = ink(N1, `${s1}px ${FACE}`);
      const k2 = ink(N2, `${s2}px ${FACE}`);
      const y1 = 236;
      const y2 = 368;
      A1.replaceChildren(nameText(N1, 22 + ox + k1.l, y1, s1));
      A2.replaceChildren(nameText(N2, 22 + ox + k2.l, y2, s2));
      B = [
        [22 + ox, 331],
        [22 + ox, 331],
      ];
      ax = 196 + ox;
      ay = y1 - 34;
      u = 1.12;
      c = 0.168;
      CX = 6 - 315 * c + ox;
      CY = 404 - 573 * c + oy;
      KW = 170;
      KX = 226 + 170 * 0.503 + ox;
      KY = 14 + 170 * 0.43;
      K0 = [196 + ox, 404 + oy, 1.42];
    } else {
      const gap = 214;
      const s = Math.min(
        240,
        (100 * (1328 - gap)) / (ink(N1, `100px ${FACE}`).w + ink(N2, `100px ${FACE}`).w),
      );
      const k1 = ink(N1, `${s}px ${FACE}`);
      const k2 = ink(N2, `${s}px ${FACE}`);
      const x0 = (VW - k1.w - k2.w - gap) / 2;
      const y = 366;
      A1.replaceChildren(nameText(N1, x0 + k1.l, y, s));
      A2.replaceChildren(nameText(N2, x0 + k1.w + gap + k2.l, y, s));
      B = [
        [x0, k1.w],
        [x0 + k1.w + gap, k2.w],
      ];
      ax = x0 + k1.w + 12;
      ay = y - 178;
      u = 1.72;
      c = 0.262;
      CX = 86 - 315 * c + ox;
      CY = 452 - 573 * c + oy;
      KW = 236;
      KX = 1262 + ox;
      KY = 122;
      K0 = [720 + ox, 430 + oy, 1.24];
    }

    const hand: [number, number] = [CX + 1322 * c, CY + 516 * c];
    const ax0 = ax - ox;
    // The string's lower points move down with the card's extra height, ramping in toward the hand.
    const lift = (y: number) => y + oy * cl((y - ay) / (hand[1] - oy - ay));
    cp.style.left = `${CX}px`;
    cp.style.top = `${CY}px`;
    cp.style.width = `${1728 * c}px`;
    kt.style.left = `${-KW * 0.503}px`;
    kt.style.top = `${-KW * 0.43}px`;
    kt.style.width = `${KW}px`;
    kt.style.transformOrigin = `50.3% ${((0.43 / (4 / 3)) * 100).toFixed(4)}%`;

    // A point on the string's path, scaled from the card's own numbers for this layout.
    const W = (p: readonly [number, number], w: number): Pt => [
      ax + p[0] * u,
      ay + p[1] * u,
      (w * u) / 1.12,
    ];
    const amp: Pt[] = [
      W([106, 42], 1),
      W([95, 66], 1.7),
      W([68, 95], 3),
      W([36, 108], 2.6),
      W([9, 93], 4.2),
      W([9, 68], 4),
      W([30, 47], 2.2),
      W([54, 29], 1.4),
      W([60, 11], 2.6),
      W([47, 0], 2.2),
      W([33, 9], 3.2),
      W([36, 29], 4.2),
      W([54, 56], 5),
      W([78, 84], 4.6),
      W([100, 106], 2.6),
    ];
    // Long first name: the "&" ends up close to the kite, so the string takes a short way there instead of looping back.
    const near = (x: number, y: number, f: number): Pt => {
      const k = cl((ax0 - 580) / 180);
      return [
        lerp(x, amp[0]![0] + (KX - 50 - amp[0]![0]) * f, k),
        lerp(y, amp[0]![1] + (KY + 66 - amp[0]![1]) * f, k),
        1.3,
      ];
    };
    const path = (dx: number, dy: number): Pt[] =>
      wide
        ? [
            [KX + dx, KY + dy, 1.1],
            [KX - 50 + dx * 0.7, KY + 66 + dy * 0.7, 1.2],
            near(KX - 250 + dx * 0.3, KY + 42 + dy * 0.3, 0.75),
            near(ax + 300, ay + 6, 0.5),
            near(ax + 222, ay + 28, 0.25),
            ...amp,
            [Math.max(ax + 186, hand[0] + 110), lift(ay + 214), 1.8],
            [Math.max(ax + 130, hand[0] + 88), lift(ay + 238), 1.4],
            [Math.max(ax + 20, hand[0] + 46), lift(ay + 226 + 8 * cl((400 - ax0) / 100)), 1.4],
            [
              Math.max((hand[0] + ax) / 2, hand[0] + 18),
              hand[1] + 24 - 14 * cl((400 - ax0) / 100),
              1.4,
            ],
            [hand[0], hand[1], 1.4],
          ]
        : [
            [KX + dx, KY + dy, 0.7],
            [KX + 30 + dx * 0.7, KY + 60 + dy * 0.7, 0.8],
            [348 + ox + dx * 0.25, ay + 20 + dy * 0.2, 0.9],
            ...amp,
            [331 + ox, lift(ay + 146), 1.2],
            [326 + ox, lift(ay + 176), 0.9],
            [290 + ox, lift(ay + 196), 0.9],
            [232 + ox, lift(ay + 201), 0.9],
            [hand[0], hand[1], 0.9],
          ];
    // The ribbon's lower run from the kite's hand to the bottom of the card. It is drawn once the names are in.
    const D: Pt[] = wide
      ? [
          [hand[0], hand[1], 1.4],
          [384 + ox, 520 + oy, 1.4],
          [402 + ox, 610 + oy, 1.4],
          [446 + ox, 690 + oy, 1.4],
          [540 + ox, 722 + oy, 1.4],
          [600 + ox, 752 + oy, 1.4],
          [612 + ox, 802 + oy, 1.6],
        ]
      : [
          [hand[0], hand[1], 0.9],
          [193 + ox, 424 + oy, 0.9],
          [200 + ox, 480 + oy, 0.9],
          [208 + ox, 545 + oy, 0.9],
          [202 + ox, 610 + oy, 0.9],
          [208 + ox, 670 + oy, 0.9],
          [199 + ox, 712 + oy, 0.9],
          [205 + ox, 743 + oy, 1],
        ];
    const kn = D[D.length - 1]!;

    // Arc lengths of the string, so the kite can be placed at any share of the way along it.
    const S0 = spline(path(0, 0));
    const LN: number[] = [0];
    for (let i = 1; i < S0.length; i++) {
      LN.push(LN[i - 1]! + Math.hypot(S0[i]![0] - S0[i - 1]![0], S0[i]![1] - S0[i - 1]![1]));
    }
    const indexAt = (p: number) => {
      const d = LN[LN.length - 1]! * (1 - p);
      let i = 0;
      while (i < LN.length - 1 && LN[i]! < d) i++;
      return i;
    };

    const col = [
      [206, 28, 16],
      [255, 92, 52],
    ] as const;

    // Each name wipes on from its left edge, the way the demo's mask does.
    const wipe = (node: SVGElement, b: readonly [number, number], p: number) => {
      const X = b[0] - b[1] * 0.3 + p * b[1] * 1.4;
      node.style.setProperty(
        "-webkit-mask",
        p >= 1 ? "none" : `linear-gradient(100deg,#000 ${X}px,#0000 ${X + b[1] * 0.24}px)`,
      );
      node.style.opacity = p <= 0 ? "0" : "1";
    };

    // The closed cover: the two names, centred under the kite.
    {
      const w = wide ? 500 : 318;
      const m = wide ? 150 : 92;
      const s = Math.min(fit(N1, FACE, w, m), fit(N2, FACE, w, m));
      const a = ink(N1, `${s}px ${FACE}`);
      const b = ink(N2, `${s}px ${FACE}`);
      if (wide) {
        K0[0] = 720 + ox + (a.w - b.w) / 2 - 6;
        CN.replaceChildren(
          nameText(N1, (VW - a.w - b.w - 300) / 2 + a.l, 470, s),
          nameText(N2, (VW + a.w - b.w + 300) / 2 + b.l, 470, s),
        );
      } else {
        CN.replaceChildren(
          nameText(N1, VW / 2 - a.w / 2 + a.l, 186, s),
          nameText(N2, VW / 2 - b.w / 2 + b.l, 668 + oy, s),
        );
      }
    }

    // One frame of the card at time `T` (seconds since the tap, plus OPEN). `still` draws the finished card.
    // The string's first three points follow the kite, which bends the four stretches of curve next to it. The rest,
    // the "&" included, never moves once it is drawn: it is painted once and kept.
    const R1S = el<HTMLCanvasElement>("r1s");
    R1S.width = VW * DS;
    R1S.height = VH * DS;
    const count = spline(path(0, 0)).length;
    const moving = (4 * count) / (path(0, 0).length - 1) / count;
    let settled = false;
    let drawnSway = -1;
    let drawnBow = -1;

    return (T, still) => {
      // The scene slides up into place as the card opens.
      const pan = still ? 1 : io(sg(T, OPEN, OPEN + 1.5));
      const off = (1 - pan) * (wide ? 790 : 580);
      scene.style.transform = off ? `translateY(${off}px)` : "";
      front.style.transform = off ? `translateY(${off * 1.25}px)` : "";

      // The cover names and date fade out as the card opens.
      const co = 1 - io(sg(T, OPEN, OPEN + 0.55));
      for (const e of [CN, cd]) {
        e.style.opacity = String(co);
        e.style.transform = `translateY(${(1 - co) * 46}px)`;
      }

      const t = T - CLOCK;
      // The ground darkens just before the details arrive.
      dk.style.opacity = dk2.style.opacity = still ? "1" : String(0.3 + 0.7 * io(sg(t, 2.6, 4)));

      // The sway of the kite and the ribbon's flutter once the string is in.
      const p = still ? 1 : io(sg(t, 0.5, 3.7));
      const f = still ? 0 : sg(t, 3.7, 4.6);
      const dx = Z * f * (Math.sin(t * 1.3) * (wide ? 6 : 7) + Math.sin(t * 2.3) * 2);
      const dy = Z * f * Math.sin(t * 1.7 + 1) * 5;
      fg.style.transform = still
        ? ""
        : `skewX(${0.5 * Math.sin(T * 1.6) + 0.25 * Math.sin(T * 2.9)}deg)`;

      // The string is drawn up to the point the kite has reached along it.
      const P = path(dx, dy);
      const i = indexAt(p);
      // While it flies everything is drawn each frame; once in, only the swaying parts, 30 times a second.
      const sway = p < 1 || still || T < drawnSway || T - drawnSway >= SWAY_GAP;
      if (sway) {
        drawnSway = T;
        const g = paint(R1, DS);
        if (p >= 1) ribbon(g, P, col, 0, moving + 1 / count);
        else if (p > 0) ribbon(g, P, col, i / S0.length, 1);
      }
      if (settled !== p >= 1) {
        settled = p >= 1;
        const s = paint(R1S, DS);
        if (settled) ribbon(s, P, col, moving, 1);
      }
      const pt = p >= 1 ? ([KX + dx, KY + dy] as const) : S0[i]!;
      const b = S0[Math.min(S0.length - 1, i + 6)]!;
      const sm = 0.16 + 0.84 * Math.pow(p, 1.7);
      const lean = p >= 1 ? 0 : cl(((pt[0] - b[0]) * 1.1) / Z, -24, 24) * (1 - Math.pow(p, 8));
      const wob = still ? 0 : Math.sin(T * 2.6) * (5 - 3 * sg(t, 3.2, 4.2));

      // From the cover the kite dives down into his hand, then flies along the string.
      const dv = still ? 1 : io(sg(T, OPEN + 0.1, OPEN + 1.4));
      const bx = Math.sin(Math.PI * dv) * 60 * Z;
      kt.style.transform =
        dv < 1
          ? `translate(${lerp(K0[0], hand[0], dv) + bx}px,${lerp(K0[1] + Math.sin(T * 1.6) * 5, hand[1], dv * dv * 0.6 + dv * 0.4)}px) rotate(${4 + wob + Math.sin(Math.PI * dv) * 38}deg) scale(${lerp(K0[2], 0.16, Math.pow(dv, 0.8))})`
          : `translate(${pt[0]}px,${pt[1]}px) rotate(${4 + lean + wob + dx * 0.5}deg) scale(${p >= 1 ? 1 : sm})`;

      wipe(A2, B[1], still ? 1 : io(sg(t, wide ? 1.9 : 1.3, wide ? 3.1 : 2.5)));
      wipe(A1, B[0], still ? 1 : io(sg(t, wide ? 1.2 : 1.9, wide ? 2.4 : 3.1)));

      // The lower ribbon grows down from the hand, its points shivering a little.
      const d = still ? 1 : io(sg(t, 3.6, 4.4));
      const h = sway ? paint(R2, DS) : null;
      if (h && d > 0) {
        ribbon(
          h,
          D.map(
            (v, k) =>
              [
                v[0] +
                  (still
                    ? 0
                    : Math.sin(T * 2 - k * 0.9) *
                      2.2 *
                      Z *
                      Math.sin((Math.PI * k) / (D.length - 1))),
                v[1],
                v[2],
              ] as const,
          ),
          col,
          0,
          d,
        );
      }

      // The bow pops in at the kite's tail.
      const k = still ? 1 : back(sg(t, 4.4, 4.9));
      if (k !== drawnBow) {
        drawnBow = k;
        drawBow(k);
      }

      fadeIns(inn, t, still);
    };

    function drawBow(k: number) {
      const r = paint(R4, DS);
      if (k > 0) {
        const sc = k * (wide ? 1.25 : 1);
        r.translate(kn[0], kn[1] - 2);
        r.scale(sc, sc);
        for (const s of [-1, 1]) {
          ribbon(
            r,
            [
              [0, 0, 1],
              [s * 7, -6, 1.5],
              [s * 14, -5, 1.7],
              [s * 14, 2, 1.7],
              [s * 7, 3, 1.4],
              [0, 0, 1],
            ],
            col,
          );
          ribbon(
            r,
            [
              [0, 0, 1.1],
              [s * 4, 7, 1.4],
              [s * 8, 13, 1.2],
            ],
            col,
          );
        }
        r.fillStyle = "#e23a1f";
        r.beginPath();
        r.arc(0, 0, 2.7, 0, 7);
        r.fill();
      }
    }
  },
};

export function KiteGuestPage(props: GuestPageProps) {
  return <SethunGuestPage {...props} design={KITE} />;
}
