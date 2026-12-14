import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";

import { type NameFace, thumbText, type ThumbArtProps } from "../thumb-text";
import { resolveLook } from "./config";

type Tone = { bg: string; ink: string; muted: string; accent: string; line: string; gold: string };

const TONES: Record<string, Tone> = {
  ivory: { bg: "#fbf6e9", ink: "#2f2a22", muted: "#6b6252", accent: "#7a2331", line: "#cdbf9a", gold: "#b0862f" },
  rose: { bg: "#fdf1ef", ink: "#3a1f22", muted: "#6b4a4e", accent: "#8a2a3a", line: "#e0bfc0", gold: "#a5793a" },
  midnight: { bg: "#141b33", ink: "#f6ecd2", muted: "#cfc2a0", accent: "#e8c46a", line: "#3a4570", gold: "#d6b05a" },
  emerald: { bg: "#0f2b23", ink: "#f6ecd2", muted: "#d2cfb0", accent: "#e8c46a", line: "#2f5a4a", gold: "#d6b05a" },
};

const FACE: NameFace = { em: 0.46, boxCqw: 80, lineHeight: 1.08, zone: [0.54, 0.8], padCqw: 0 };
const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];
const DOTS = Array.from({ length: 16 }, (_, i) => i * 22.5);

/**
 * A still mandala: two rings, eight petals, a dotted orbit and a centre jewel, on a 90 x 160 grid.
 * Names and date sit as one group, centred in the space below the mandala.
 */
export function GoldenThumb({ card, size }: ThumbArtProps) {
  const t = TONES[resolveLook(card.look).backdrop]!;
  const { name1, name2, date, nameStyle } = thumbText(card, size, FACE);
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ background: t.bg, color: t.ink, fontFamily: '"Cormorant Garamond", Georgia, serif' }}
    >
      <svg viewBox="0 0 90 160" className="absolute inset-0 size-full" aria-hidden>
        <rect x="4" y="4" width="82" height="152" fill="none" stroke={t.gold} strokeWidth="0.5" />
        <rect x="6" y="6" width="78" height="148" fill="none" stroke={t.line} strokeWidth="0.25" />
        <g transform="translate(45 44)">
          <circle r="27" fill="none" stroke={t.gold} strokeWidth="0.35" />
          <circle r="22" fill="none" stroke={t.line} strokeWidth="0.3" />
          {DOTS.map((a) => (
            <circle key={a} cx="0" cy="-31" r="0.9" fill={t.gold} transform={`rotate(${a})`} />
          ))}
          {PETALS.map((a) => (
            <ellipse
              key={a}
              cx="0"
              cy="-15"
              rx="3.4"
              ry="7.5"
              fill={t.gold}
              fillOpacity="0.28"
              stroke={t.gold}
              strokeWidth="0.35"
              transform={`rotate(${a})`}
            />
          ))}
          <circle r="5" fill={t.accent} />
        </g>
      </svg>
      <div
        className="absolute inset-x-[10%] flex flex-col items-center justify-center gap-[4cqw] text-center"
        style={{ top: "54%", bottom: "8%" }}
      >
        <p className="font-medium" style={{ ...nameStyle, lineHeight: 1.08 }}>
          {name1} &amp; {name2}
        </p>
        <p style={{ fontSize: "max(12px, 13cqw)", lineHeight: 1, color: t.muted }}>{date}</p>
      </div>
    </div>
  );
}
