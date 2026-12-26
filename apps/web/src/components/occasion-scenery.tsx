import type { Occasion } from "@invite-me/api/invites/card";
import { type CSSProperties, type MouseEvent, useState } from "react";

import araliya from "@/presets/mayura-raathri/art/araliya.webp";
import butterfly from "@/presets/nelum/art/butterfly.webp";
import lamp from "@/presets/ran-poruwa/art/lamp.webp";
import "./occasion-scenery.css";

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** Throws small pieces out from the spot that was pressed, then removes them. */
function burst(event: MouseEvent<HTMLElement>, kind: "petal" | "paper") {
  const layer = event.currentTarget.closest(".oc-scenery");
  if (!layer || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const from = event.currentTarget.getBoundingClientRect();
  const box = layer.getBoundingClientRect();
  for (let i = 0; i < 22; i++) {
    const piece = document.createElement("i");
    piece.className = `oc-bit is-${kind}`;
    piece.style.left = `${from.left + from.width / 2 - box.left}px`;
    piece.style.top = `${from.top + from.height / 2 - box.top}px`;
    piece.style.setProperty("--hue", CONFETTI[i % CONFETTI.length]!);
    layer.append(piece);
    const angle = (i / 22) * Math.PI * 2;
    const reach = 60 + ((i * 37) % 80);
    piece.animate(
      [
        { translate: "0 0", rotate: "0deg", opacity: 1 },
        { translate: `${Math.cos(angle) * reach}px ${Math.sin(angle) * reach - 40}px`, rotate: `${i % 2 ? 220 : -220}deg`, opacity: 1, offset: 0.4, easing: "ease-in" },
        { translate: `${Math.cos(angle) * reach * 1.3}px ${Math.sin(angle) * reach + 190}px`, rotate: `${i % 2 ? 480 : -480}deg`, opacity: 0 },
      ],
      { duration: 1500 + (i % 5) * 120, easing: "cubic-bezier(0.15, 0.7, 0.3, 1)" },
    ).onfinish = () => piece.remove();
  }
}

/** Strands of blossom hanging from the top: distance from its edge, how many flowers, and when it drops in. */
const STRANDS = [
  [1.5, 9, 0.1],
  [5.5, 6, 0.25],
  [9.5, 11, 0.4],
  [13.5, 5, 0.55],
] as const;
/** Falling petals: where across the page, how long the fall takes and when it starts. */
const PETALS = [
  [7, 13, 0],
  [21, 17, 5],
  [34, 12, 9],
  [66, 15, 2],
  [79, 11, 7],
  [92, 16, 3.5],
] as const;

function Wedding() {
  const [dark, setDark] = useState<readonly number[]>([]);
  return (
    <>
      {(["left", "right"] as const).map((side) => (
        <div key={side} className={`oc-strands is-${side}`}>
          {STRANDS.map(([at, count, delay]) => (
            <span key={at} className="oc-strand" style={vars({ [side]: `${at}%`, "--in": `${delay}s` })}>
              {Array.from({ length: count }, (_, i) => (
                <i key={i} />
              ))}
            </span>
          ))}
        </div>
      ))}
      {(["left", "right"] as const).map((side, i) => (
        <button key={side} type="button" tabIndex={-1} aria-hidden className={`oc-spray is-${side} oc-pop`} style={vars({ "--in": `${0.5 + i * 0.15}s` })} onClick={(event) => burst(event, "petal")}>
          <img src={araliya} alt="" draggable={false} />
        </button>
      ))}
      {(["left", "right"] as const).map((side, i) => (
        <button
          key={side}
          type="button"
          aria-label={dark.includes(i) ? "Light the lamp" : "Put out the lamp"}
          className={`oc-lamp is-${side} oc-pop`}
          data-out={dark.includes(i) || undefined}
          style={vars({ "--in": `${0.8 + i * 0.2}s` })}
          onClick={() => setDark((now) => (now.includes(i) ? now.filter((n) => n !== i) : [...now, i]))}
        >
          <img src={lamp} alt="" draggable={false} />
          <i />
        </button>
      ))}
      <img src={butterfly} alt="" className="oc-butterfly" draggable={false} />
      {PETALS.map(([x, time, wait]) => (
        <i key={x} className="oc-fall" style={vars({ left: `${x}%`, "--time": `${time}s`, "--wait": `${wait}s` })} />
      ))}
    </>
  );
}

const CONFETTI = ["#ffd23f", "#ff5d8f", "#35d0ba", "#ff8a3d", "#a78bfa", "#fff6e6"];
/** Balloons either side: from the edge, down the page, size, colour and when each arrives. */
const BALLOONS = [
  { side: "left", at: 3, top: "22%", size: 1, hue: "#ff5d8f", delay: 0.2 },
  { side: "left", at: 12, top: "42%", size: 0.74, hue: "#ffd23f", delay: 0.55 },
  { side: "right", at: 4, top: "52%", size: 0.92, hue: "#35d0ba", delay: 0.35 },
  { side: "right", at: 13, top: "16%", size: 0.66, hue: "#a78bfa", delay: 0.7 },
  { side: "left", at: 6, top: "66%", size: 0.6, hue: "#ff8a3d", delay: 0.85 },
  { side: "right", at: 9, top: "72%", size: 0.78, hue: "#ffd23f", delay: 1 },
] as const;

function Birthday() {
  const [popped, setPopped] = useState<readonly number[]>([]);
  function pop(event: MouseEvent<HTMLElement>, i: number) {
    burst(event, "paper");
    setPopped((now) => [...now, i]);
    // A new one floats up in its place.
    window.setTimeout(() => setPopped((now) => now.filter((n) => n !== i)), 2400);
  }
  return (
    <>
      <svg className="oc-bunting" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden>
        <path d="M0 4Q300 74 600 14T1200 4" fill="none" stroke="currentColor" strokeWidth="2" opacity=".6" vectorEffect="non-scaling-stroke" />
        {Array.from({ length: 24 }, (_, i) => {
          const t = ((i % 12) + 0.5) / 12;
          const x = (i < 12 ? 0 : 600) + t * 600;
          const [from, bend, to] = i < 12 ? [4, 74, 14] : [14, -46, 4];
          const y = (1 - t) * (1 - t) * from + 2 * (1 - t) * t * bend + t * t * to;
          return <path key={x} className="oc-flag" style={vars({ "--in": `${0.1 + i * 0.03}s` })} d={`M${x - 17} ${y}h34l-17 30Z`} fill={CONFETTI[i % 5]} />;
        })}
      </svg>
      {BALLOONS.map((b, i) =>
        popped.includes(i) ? null : (
          <button
            key={b.delay}
            type="button"
            aria-label="Pop the balloon"
            className="oc-balloon"
            style={vars({ [b.side]: `${b.at}%`, top: b.top, "--size": b.size, "--in": `${b.delay}s` })}
            onClick={(event) => pop(event, i)}
          >
            <svg viewBox="0 0 60 118">
              <path d="M30 70c-4 13 6 19 0 31s2 11 0 17" fill="none" stroke="currentColor" strokeWidth="1.200" opacity=".7" />
              <path d="m25 72 5-7 5 7Z" fill={b.hue} />
              <ellipse cx="30" cy="34" rx="28" ry="33" fill={b.hue} />
              <path d="M13 26c1-9 6-14 13-17" fill="none" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" opacity=".6" />
            </svg>
          </button>
        ),
      )}
      {Array.from({ length: 28 }, (_, i) => (
        <i key={i} className="oc-confetti" style={vars({ left: `${(i * 37) % 100}%`, "--hue": CONFETTI[i % CONFETTI.length]!, "--wait": `${(i % 9) * 0.13}s`, "--time": `${2.4 + (i % 5) * 0.4}s` })} />
      ))}
    </>
  );
}

/** What hangs round a page of designs: blossom, lamps and a butterfly for weddings; bunting and balloons for birthdays. */
export function OccasionScenery({ occasion }: { occasion: Occasion }) {
  return <div className="oc-scenery">{occasion === "birthday" ? <Birthday /> : <Wedding />}</div>;
}
