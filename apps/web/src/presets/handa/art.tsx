import type { ReactNode } from "react";

import type { GuestPageProps } from "../types";
import {
  type BuildContext,
  type Design,
  type Frame,
  GENERAL_SANS,
  type Layout,
  OPEN,
  SethunGuestPage,
  type Words,
} from "../sethun/card";
import { back, cl, loaded, fontsReady, ink, io, lerp, oc, sg } from "../sethun/kit";
import { moonOn } from "./moon";
import "./handa.css";
import couple from "./layers/handa_couple.webp";
import grain from "./layers/grain.webp";
import front from "./layers/handa_front.webp";
import glint from "./layers/handa_glint.webp";
import bg from "./layers/handa_bg.webp";
import frontWide from "./layers/hwide_front.webp";
import glintWide from "./layers/hwide_glint.webp";
import bgWide from "./layers/hwide_bg.webp";
import moonmap from "./layers/moonmap.webp";

/*
 * Handa, Sethun's card for a Sinhala and Tamil wedding. The moon is the real one for the evening of the wedding, lit
 * pixel by pixel from a moon picture, and the names are cut out of the moonlight. The drawing is the demo's, kept line
 * for line; only the markup comes from React and the data from `words`.
 */

/** The serif faces, named so the canvas and the CSS agree. */
const FACE = `"Handa NSD", "Handa NSS", "Handa NST"`;
const F = (s: number) => `500 ${s}px ${FACE}`;
const GENERAL = `"General Sans", sans-serif`;

type Buttons = Parameters<Design["render"]>[0]["buttons"];

/**
 * The photo's place in the stage. One uniform scale covers the box and centres the picture, so the photo layers and
 * everything placed on the photo (couple, moon, horizon text, names) move together and never stretch.
 */
type Photo = {
  k: number;
  ox: number;
  oy: number;
  box: { left: number; top: number; width: number; height: number };
  x: (v: number) => number;
  y: (v: number) => number;
};
function photo({ wide, VW, VH }: Layout): Photo {
  const DW = wide ? 1440 : 375;
  const DH = wide ? 900 : 812;
  const k = Math.max(VW / DW, VH / DH);
  const ox = (VW - DW * k) / 2;
  const oy = (VH - DH * k) / 2;
  return {
    k,
    ox,
    oy,
    box: { left: ox, top: oy, width: DW * k, height: DH * k },
    x: (v) => ox + v * k,
    y: (v) => oy + v * k,
  };
}

/** The card's markup for one layout. Only the blocks of that layout are rendered, as the demo hides the others. */
function render({
  layout,
  words,
  buttons,
}: {
  layout: Layout;
  words: Words;
  buttons: Buttons;
}): ReactNode {
  const { wide, VW, VH } = layout;
  const P = photo(layout);
  const dx = (VW - (wide ? 1440 : 375)) / 2;
  const moon = moonOn(words.iso);
  const full = Math.round(moon.f * 100);
  const say =
    full < 3
      ? "No moon that night, just stars."
      : moon.late
        ? `A late moon that night, ${full}% full.`
        : `The moon is ${full}% full that night. Look up.`;

  const [h0, h1] = words.hosts;
  const [connectorFirst, ...connectorWords] = words.connector.split(" ");
  const connectorRest = connectorWords.join(" ");
  const guestLine = [words.guest, words.seats].filter(Boolean).join(", ");
  const dateLine = words.dateLine;
  const venue = words.venue ? (
    words.map ? (
      <a href={words.map} target="_blank" rel="noopener noreferrer">
        <b>
          <u>{words.venue}</u>
        </b>
      </a>
    ) : (
      <b>
        <u>{words.venue}</u>
      </b>
    )
  ) : null;

  return (
    <>
      <img className="abs" src={wide ? bgWide : bg} alt="" aria-hidden style={P.box} />
      <div
        className="abs f"
        style={{ background: "linear-gradient(#061226a0,#06122600 30%)" }}
        aria-hidden
      />
      <canvas className="abs f" data-el="SK" aria-hidden />
      <div className="abs" data-el="ha" aria-hidden />
      <canvas className="abs f" data-el="MN" aria-hidden />
      <img className="abs" src={wide ? frontWide : front} alt="" aria-hidden style={P.box} />
      <img
        className="abs glint"
        data-el="gl"
        src={wide ? glintWide : glint}
        alt=""
        aria-hidden
        style={P.box}
      />
      <img
        className="abs"
        data-el="cp"
        src={couple}
        alt=""
        aria-hidden
        style={
          wide
            ? { left: P.x(48), top: P.y(604), width: 400 * P.k }
            : { left: P.x(62), top: P.y(447), width: 240 * P.k }
        }
      />
      <div
        className="abs f"
        aria-hidden
        style={
          wide
            ? {
                background: "linear-gradient(#0000 62%,#08101ce0 88%,#08101cf5)",
                WebkitMaskImage: "linear-gradient(90deg,#0004 30%,#000 50%)",
              }
            : { background: "linear-gradient(#0000 70%,#08101cc8 79%,#08101cf2 92%)" }
        }
      />
      <canvas className="abs f" data-el="C" aria-hidden />

      {h0 ? (
        <div
          className="abs m"
          data-in="3.7"
          data-fit
          style={
            wide
              ? { left: 56, top: 36, width: 420, height: 60 }
              : { left: 22, top: 26, width: 150, height: 64 }
          }
        >
          <b>{h0}</b>
          {h1 ? (
            wide ? (
              <>
                {" "}
                {connectorFirst}
                <br />
                {connectorRest} <b>{h1}</b>
              </>
            ) : (
              <>
                <br />
                {words.connector}
                <br />
                <b>{h1}</b>
              </>
            )
          ) : null}
        </div>
      ) : null}
      <div
        className="abs m"
        data-in="3.85"
        data-fit
        style={
          wide
            ? { right: 56, top: 36, width: 560, height: 60, textAlign: "right" }
            : { right: 22, top: 26, width: 170, height: 64, textAlign: "right" }
        }
      >
        {words.request} {words.occasion}
      </div>

      <div className="abs say" data-in="3.2" style={{ top: P.y(wide ? 430 : 398) }}>
        {say}
      </div>

      {wide ? (
        <div className="abs date" data-in="4" style={{ left: 640 + dx, top: VH - 260 }}>
          {words.weekday}
          <br />
          {words.day} {words.month} {words.year}
        </div>
      ) : (
        <div
          className="abs date"
          data-in="4"
          style={{ left: 0, right: 0, top: VH - 180, textAlign: "center" }}
        >
          {dateLine}
        </div>
      )}

      <div
        className="abs m"
        data-in="4.15"
        data-fit
        style={
          wide
            ? { left: 642 + dx, top: VH - 132, width: 190, height: 86 }
            : { left: 22, top: VH - 140, width: 150, height: 84 }
        }
      >
        <b>{words.time}</b>
        {words.events.map((ev) => (
          <span key={`${ev.label}${ev.time}`}>
            <br />
            {ev.label}
            {ev.time ? (
              <>
                <br />
                at {ev.time}
              </>
            ) : null}
          </span>
        ))}
      </div>
      <div
        className="abs m"
        data-in="4.25"
        data-fit
        style={
          wide
            ? { left: 842 + dx, top: VH - 132, width: VW - (buttons.table ? 442 : 374) - 842 - dx - 16, height: 86 }
            : { right: 22, top: VH - 140, width: 175, height: 62, textAlign: "right" }
        }
      >
        {venue}
        {words.city ? `, ${words.city}` : null}
        {guestLine ? (
          <>
            <br />
            {guestLine}
          </>
        ) : null}
        {words.seatLabel ? (
          <>
            <br />
            {words.seatLabel}
          </>
        ) : null}
      </div>

      <button {...buttons.cta} className="btn" data-in="4.4" data-pop="1" />
      {buttons.table ? <button {...buttons.table} className="i table" data-in="4.55" data-pop="1" /> : null}
      <button {...buttons.info} className="i" data-in="4.55" data-pop="1">
        i
      </button>
      <div className="abs cover-date" data-el="cd" style={{ top: P.y(wide ? 430 : 420) }}>
        {dateLine}
      </div>
      <div className="sx-grain" style={{ backgroundImage: `url(${grain})` }} aria-hidden />
    </>
  );
}

/** Draws the card's moon, stars and names for each frame. Every measurement is taken once here, from the real faces. */
async function build({ root, el, layout, words }: BuildContext): Promise<Frame> {
  const { wide, VW, VH, DS } = layout;
  const CW = VW * DS;
  const CH = VH * DS;
  const [N1, N2] = words.names;
  const moon = moonOn(words.iso);
  const P = photo(layout);
  const MX = P.x(wide ? 690 : 187.5);
  const MY = wide ? P.y(236) : Math.max(P.y(252), 0.3 * VH);
  const R = wide ? 158 : 122;
  const AS = wide ? 84 : 62;
  const w = (t: string, s = 100) => ink(t, F(s));

  // Each face on its own: a family list loads only the first face in WebKit, and the names would be measured in a stand-in.
  await fontsReady(['500 20px "Handa NSD"', '500 20px "Handa NSS"', '500 20px "Handa NST"']);
  await fontsReady([`italic 500 20px ${FACE}`, `600 20px ${GENERAL}`, `500 20px ${GENERAL}`]);

  // Each name is sized to its own space: the wide card runs them along the moon's sides, the phone stacks them.
  type Name = { t: string; s: number; x: number; y: number };
  let N: Name[];
  if (wide) {
    const lap = R * 0.46;
    const a = w(N1);
    const b = w(N2);
    const s = Math.min(
      236,
      (100 * (MX - R + lap - 56)) / a.w,
      (100 * (VW - 56 - MX - R + lap)) / b.w,
    );
    const A = w(N1, s);
    const B = w(N2, s);
    const y = MY + w("n", s).u * 0.62;
    N = [
      { t: N1, s, x: MX - R + lap - A.w + A.l, y },
      { t: N2, s, x: MX + R - lap + B.l, y },
    ];
  } else {
    // A name fits the width and stays clear of the moon, the & and the line above and below it.
    const fitn = (t: string, lim: number) => {
      const k = w(t);
      return Math.min(136, (100 * (VW - 44)) / k.w, (100 * lim) / (k.u + k.d));
    };
    const s1 = fitn(N1, 122);
    const s2 = fitn(N2, 109);
    const A = w(N1, s1);
    const B = w(N2, s2);
    const y1 = Math.min(MY - R * 0.36, MY - 31 - A.d);
    const y2 = Math.max(
      Math.min(MY + R * 0.42 + ink("S", `500 ${s2}px ${FACE}`).u * 0.86, P.y(392) - B.d),
      MY + 31 + B.u,
    );
    N = [
      { t: N1, s: s1, x: (VW - A.w) / 2 + A.l, y: y1 },
      { t: N2, s: s2, x: (VW - B.w) / 2 + B.l, y: y2 },
    ];
  }
  const ak = ink("&", `italic 500 ${AS}px ${FACE}`);

  const moonImg = new Image();
  moonImg.src = moonmap;
  await loaded([moonImg, ...root.querySelectorAll<HTMLImageElement>("img")]);

  // The moon, lit pixel by pixel: `mc` is its colour, `mk` its shape.
  const n = moonImg.width;
  const mc = document.createElement("canvas");
  const mk = document.createElement("canvas");
  mc.width = mc.height = mk.width = mk.height = n;
  const mg = mc.getContext("2d", { willReadFrequently: true })!;
  const kg = mk.getContext("2d")!;
  mg.drawImage(moonImg, 0, 0);
  const src = mg.getImageData(0, 0, n, n).data;
  const o1 = mg.createImageData(n, n);
  const o2 = kg.createImageData(n, n);
  let last = -1;

  const paint = (f: number) => {
    if (Math.abs(f - last) < 1e-4) return;
    last = f;
    const lz = 2 * f - 1;
    const s = Math.sqrt(1 - lz * lz);
    const lx = -Math.sin(moon.limb) * s;
    const ly = Math.cos(moon.limb) * s;
    const h = cl((f - 0.75) / 0.2);
    const K = 1.9 + 0.9 * h;
    const G = 0.6 - 0.24 * h;
    const c = n / 2;
    const rr = n / 2 - 2;
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i += 4) {
        const r = Math.hypot(x - c + 0.5, y - c + 0.5);
        if (r > rr + 1) {
          o1.data[i + 3] = 0;
          o2.data[i + 3] = 0;
          continue;
        }
        const X = src[i]! / 127.5 - 1;
        const Y = src[i + 1]! / 127.5 - 1;
        const z = Math.sqrt(Math.max(0, 1 - X * X - Y * Y));
        const d = X * lx + Y * ly + z * lz;
        const sx = (x - c + 0.5) / rr;
        const sy = -(y - c + 0.5) / rr;
        const sd = sx * lx + sy * ly + Math.sqrt(Math.max(0, 1 - sx * sx - sy * sy)) * lz;
        const sl = sd <= 0 ? 0 : Math.pow(Math.min(1, sd * K + 0.04 * h), G);
        const wb = cl((0.93 - r / rr) / 0.28);
        const dm = sd + (d - sd) * wb * wb;
        const q0 = cl((dm + 0.02) / 0.16);
        const l =
          dm <= -0.02
            ? 0
            : Math.pow(Math.min(1, Math.max(0, dm) * K + 0.04 * h), G) * q0 * q0 * (3 - 2 * q0);
        const v = src[i + 2]!;
        const e = cl(rr + 1 - r);
        const rim = Math.pow(cl((r / rr - 0.93) / 0.07), 3) * (1 - f) * 34;
        const wv = (v - 200) * 0.22;
        const D = [24 + wv + rim, 40 + wv + rim, 68 + wv + rim * 1.2];
        const B = [v * 1.03, v * 0.985, v * 0.89];
        for (let k = 0; k < 3; k++) o1.data[i + k] = D[k]! + (B[k]! - D[k]!) * l;
        o1.data[i + 3] = 255 * e * (1 - h * (1 - Math.min(1, l * 1.7)));
        o2.data[i + 3] = 255 * cl((sl - 0.47) * 22 + 0.5) * e;
      }
    mg.putImageData(o1, 0, 0);
    kg.putImageData(o2, 0, 0);
  };

  // Puts the moon's picture at (x, y), tilted by the angle the moon has in the sky that evening.
  const put = (
    g: CanvasRenderingContext2D,
    c: HTMLCanvasElement,
    x: number,
    y: number,
    r: number,
  ) => {
    g.save();
    g.translate(x, y);
    g.rotate(moon.q);
    g.drawImage(c, -r, -r, 2 * r, 2 * r);
    g.restore();
  };

  const SK = el<HTMLCanvasElement>("SK");
  const MN = el<HTMLCanvasElement>("MN");
  const C = el<HTMLCanvasElement>("C");
  for (const c of [SK, MN, C]) {
    c.width = CW;
    c.height = CH;
  }
  const T1 = document.createElement("canvas");
  const T2 = document.createElement("canvas");
  for (const c of [T1, T2]) {
    c.width = CW;
    c.height = CH;
  }
  const ctx = (c: HTMLCanvasElement) => {
    const g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.clearRect(0, 0, CW, CH);
    g.scale(DS, DS);
    return g;
  };

  const ST = Array.from({ length: wide ? 150 : 80 }, (_, i) => ({
    x: (i * 0.6180339 + 0.13) % 1,
    y: Math.pow((i * 0.7548776) % 1, 1.25) * (wide ? 0.36 : 0.44),
    r: 0.35 + Math.pow((i * 0.5698) % 1, 4) * 1.05,
    p: i * 2.4,
  }));

  const ha = el("ha");
  const gl = el<HTMLImageElement>("gl");
  const cp = el<HTMLImageElement>("cp");
  const cd = el("cd");
  const inn = [...root.querySelectorAll<HTMLElement>("[data-in]")];

  const names = (g: CanvasRenderingContext2D, col: string) => {
    g.fillStyle = col;
    for (const o of N) {
      g.font = F(o.s);
      g.fillText(o.t, o.x, o.y);
    }
    g.font = `italic 500 ${AS}px ${FACE}`;
    g.fillText("&", MX - ak.w / 2 + ak.l, MY + (ak.u - ak.d) / 2 + (wide ? 0 : 4));
  };

  // The cover: the ring and the names as the closed card shows them.
  const cover = (g: CanvasRenderingContext2D) => {
    const W = R * 1.5;
    const s = Math.min((100 * W) / ink(N1, F(100)).w, (100 * W) / ink(N2, F(100)).w, R * 0.52);
    const A = ink(N1, F(s));
    const B = ink(N2, F(s));
    g.strokeStyle = "#f7f0dfb0";
    g.lineWidth = wide ? 1.5 : 1.1;
    g.beginPath();
    g.arc(MX, MY, R, 0, 7);
    g.stroke();
    g.fillStyle = "#f7f0df";
    g.font = F(s);
    g.fillText(N1, MX - A.w / 2 + A.l, MY - R * 0.22);
    g.fillText(N2, MX - B.w / 2 + B.l, MY + R * 0.52);
    const amp = `italic 500 ${s * 0.62}px ${FACE}`;
    g.font = amp;
    const k = ink("&", amp);
    g.fillText("&", MX - k.w / 2 + k.l, MY + R * 0.02);
  };

  const frame: Frame = (T, still) => {
    // `T` is the card's clock (seconds since the tap plus OPEN). The demo's own clock starts at the tap.
    const t = still ? 1e4 : T - OPEN;
    const up = still ? 1 : oc(sg(t, 0.15, 3));
    const f = still ? moon.f : lerp(Math.min(0.03, moon.f), moon.f, io(sg(t, 0.9, 3.4)));
    const y0 = VH * (wide ? 0.52 : 0.6) + R;
    const my = lerp(y0, MY, up);
    const a = 1 - io(sg(t, 0, 0.6));

    paint(f);
    put(ctx(MN), mc, MX, my, R);

    // The sky shows more stars when the moon is thin.
    const k = ctx(SK);
    const sf = 1 - 0.72 * f;
    for (const s of ST) {
      const tw = still ? 0.8 : 0.62 + 0.38 * Math.sin(T * 1.7 + s.p);
      k.globalAlpha = tw * sf * (0.55 + s.r * 0.45);
      k.fillStyle = "#e9efff";
      k.beginPath();
      k.arc(s.x * VW, s.y * VH, s.r * (wide ? 1.25 : 1), 0, 7);
      k.fill();
    }

    const H = R * (wide ? 4.4 : 4.2);
    const br = Math.pow(f, 0.7) * up;
    ha.style.cssText = `left:${MX - H}px;top:${my - H}px;width:${2 * H}px;height:${2 * H}px;opacity:${br};background:radial-gradient(#c9d6ff48 22%,#9db7ff2a 30%,#6f93e81c 48%,#0000 70%)`;
    gl.style.opacity = String(
      still
        ? Math.min(1, 0.12 + 0.95 * br)
        : Math.min(1, (0.12 + 0.95 * br) * (1 + 0.05 * Math.sin(T * 2.2))),
    );
    cp.style.filter = `brightness(${0.42 + 0.58 * Math.max(br, 0.42 * up)})`;

    // The names are cream in the sky and dark wherever the moon's light is behind them.
    const q = ctx(T1);
    names(q, "#f7f0df");
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = "destination-in";
    const z = ctx(T2);
    names(z, "#0b1a36");
    z.globalCompositeOperation = "destination-in";
    put(z, mk, MX, my, R);

    const e = ctx(C);
    e.setTransform(1, 0, 0, 1, 0, 0);
    const show = still ? 1 : io(sg(t, 1, 3));
    if (show > 0) {
      // The moonlight uncovers the names from the bottom up.
      if (show < 1)
        for (const L of [q, z]) {
          L.setTransform(1, 0, 0, 1, 0, 0);
          L.globalCompositeOperation = "destination-in";
          const yb = lerp(P.y(wide ? 430 : 420), P.y(20), show) * DS;
          const gr = L.createLinearGradient(0, yb, 0, yb + 90 * DS);
          gr.addColorStop(0, "#0000");
          gr.addColorStop(1, "#000");
          L.fillStyle = gr;
          L.fillRect(0, 0, CW, CH);
        }
      e.drawImage(T1, 0, 0);
      e.drawImage(T2, 0, 0);
    }
    cd.style.opacity = String(a);
    if (a > 0) {
      e.scale(DS, DS);
      e.globalAlpha = a;
      cover(e);
    }

    // The texts and buttons come in with the demo's timing: 0.6 s each, buttons grow in.
    for (const d of inn) {
      const start = Number(d.dataset.in);
      const p = still ? 1 : sg(t, start, start + 0.6);
      const zz = oc(p);
      d.style.opacity = String(cl(p * 1.6));
      d.style.transform =
        p >= 1
          ? ""
          : d.dataset.pop
            ? `scale(${0.86 + 0.14 * back(p)})`
            : `translateY(${(1 - zz) * 12}px)`;
    }
  };
  return frame;
}

export const HANDA: Design = {
  id: "handa",
  render,
  build,
  // The last button is in at 4.55 + 0.6 s of card time since the tap; `liveAt` is the same moment in code seconds.
  liveAt: 4.55 + 0.6 + OPEN,
  stylesheets: [GENERAL_SANS],
};

export function HandaGuestPage(props: GuestPageProps) {
  return <SethunGuestPage {...props} design={HANDA} />;
}
