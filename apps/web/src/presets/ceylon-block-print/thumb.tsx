import "@fontsource/hanken-grotesk/latin-400.css";
import "@fontsource/hanken-grotesk/latin-600.css";

import { type NameFace, thumbText, type ThumbArtProps } from "../thumb-text";
import { resolveLook } from "./config";

type Tone = { back: string; paper: string; ink: string; text: string; leaf: string; dark: string };

const TONES: Record<string, Tone> = {
  crimson: { back: "#2b1519", paper: "#e8e1d3", ink: "#a50f2b", text: "#7a0d20", leaf: "#a50f2b", dark: "#7a0d20" },
  coral: { back: "#17203d", paper: "#d86a5e", ink: "#1c2748", text: "#1c2748", leaf: "#55764f", dark: "#1c2748" },
};

const FACE: NameFace = { em: 0.66, boxCqw: 80, lineHeight: 1.05, zone: [0.17, 0.53], padCqw: 6 };
const CELLS = Array.from({ length: 6 }, (_, i) => 12 + i * 11 + 5.5);

/** A block-print card: paper with a double rule, corner pieces, a name band and a row of ornaments. Grid 90 x 160. */
export function CeylonThumb({ card, size }: ThumbArtProps) {
  const t = TONES[resolveLook(card.look).palette]!;
  const { name1, name2, date, nameStyle } = thumbText(card, size, FACE);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.back }}>
      <div className="absolute" style={{ inset: "6%", background: t.paper, borderRadius: "2.5cqw", color: t.text }}>
        <svg viewBox="0 0 90 160" className="absolute inset-0 size-full" aria-hidden>
          <rect x="3.6" y="3.6" width="82.8" height="152.8" fill="none" stroke={t.ink} strokeWidth="0.5" />
          <rect x="5.2" y="5.2" width="79.6" height="149.6" fill="none" stroke={t.ink} strokeWidth="0.2" />
          <g transform="translate(6 6)">
            <path d="M0 0h10C10 5.5 5.5 10 0 10Z" fill={t.leaf} />
            <circle cx="1.6" cy="1.6" r="2.8" fill={t.dark} />
          </g>
          <g transform="translate(84 6) scale(-1 1)">
            <path d="M0 0h10C10 5.5 5.5 10 0 10Z" fill={t.leaf} />
            <circle cx="1.6" cy="1.6" r="2.8" fill={t.dark} />
          </g>
          <path d="M12 128H78M12 146H78" stroke={t.ink} strokeWidth="0.4" />
          {CELLS.map((cx, i) =>
            i % 2 === 0 ? (
              <path
                key={i}
                d={`M${cx} 131.5 L${cx + 5.5} 137 L${cx} 142.5 L${cx - 5.5} 137Z`}
                fill="none"
                stroke={t.ink}
                strokeWidth="0.45"
              />
            ) : (
              <circle key={i} cx={cx} cy="137" r="4.2" fill={t.ink} fillOpacity="0.18" stroke={t.ink} strokeWidth="0.45" />
            ),
          )}
          {CELLS.map((cx, i) => (
            <circle key={`d${i}`} cx={cx} cy="137" r="1" fill={t.ink} />
          ))}
        </svg>
        <p
          className="absolute left-[10%] right-[10%] border-y py-[3cqw] font-semibold"
          style={{
            ...nameStyle,
            top: "17%",
            fontFamily: '"Fraunces Variable", Fraunces, Georgia, serif',
            borderColor: t.ink,
            color: t.ink,
            lineHeight: 1.05,
          }}
        >
          {name1} &amp; {name2}
        </p>
        <p className="absolute left-[10%] font-semibold" style={{ top: "60%", fontSize: "max(12px, 13cqw)", color: t.text }}>
          {date}
        </p>
      </div>
    </div>
  );
}
