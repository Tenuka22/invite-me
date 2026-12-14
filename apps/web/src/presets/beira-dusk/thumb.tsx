import "@fontsource/gloock/latin-400.css";

import { type NameFace, thumbText, type ThumbArtProps } from "../thumb-text";
import { resolveLook } from "./config";

type Tone = { sky: string; sun: string; sil: string; ink: string; water: string; light: string };

const TONES: Record<string, Tone> = {
  dusk: {
    sky: "linear-gradient(180deg, #f7c98a 0%, #f2a66e 46%, #df7a5f 100%)",
    sun: "#fcd98c",
    sil: "#4a1d2c",
    ink: "#33131f",
    water: "linear-gradient(180deg, #8e4458 0%, #3d2340 100%)",
    light: "#fbf3e4",
  },
  golden: {
    sky: "linear-gradient(180deg, #fbe6b0 0%, #f6c98a 46%, #eea06c 100%)",
    sun: "#fff0b8",
    sil: "#4a1d2c",
    ink: "#33131f",
    water: "linear-gradient(180deg, #8e4458 0%, #3d2340 100%)",
    light: "#fbf3e4",
  },
};

const FACE: NameFace = { em: 0.6, boxCqw: 84, lineHeight: 1.1, zone: [0.1, 0.31], padCqw: 0 };

/** A dusk poster: a sun over a water line, a pavilion and two palms, in flat silhouette. Grid 90 x 160. */
export function BeiraThumb({ card, size }: ThumbArtProps) {
  const t = TONES[resolveLook(card.look).hour]!;
  const { name1, name2, date, nameStyle } = thumbText(card, size, FACE);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.sky, fontFamily: "Gloock, Georgia, serif" }}>
      <svg viewBox="0 0 90 160" className="absolute inset-0 size-full" aria-hidden>
        <circle cx="45" cy="100" r="15" fill={t.sun} />
        <g fill={t.sil} stroke="none">
          <path d="M8 104V92h34v12Z" />
          <path d="M4 92 25 77 46 92Z" />
          <path d="M25 77V69" stroke={t.sil} strokeWidth="1" />
        </g>
        <g fill="none" stroke={t.sil} strokeWidth="1.5" strokeLinecap="round">
          <path d="M66 104Q63 84 68 60" />
          <path d="M68 60q-9-6-16 0M68 60q8-7 15-1M68 60q-7-3-13 6M68 60q6-3 12 6" />
          <path d="M80 104Q78 90 82 74" />
          <path d="M82 74q-7-5-13 1M82 74q7-6 13 0" />
        </g>
      </svg>
      <div className="absolute inset-x-0 top-[65%] bottom-0" style={{ background: t.water }} />
      <p
        className="absolute inset-x-[8%] top-[10%] text-center"
        style={{ ...nameStyle, color: t.ink, lineHeight: 1.1 }}
      >
        {name1} &amp; {name2}
      </p>
      <p className="absolute inset-x-0 bottom-[6%] text-center" style={{ color: t.light, fontSize: "max(12px, 13cqw)" }}>
        {date}
      </p>
    </div>
  );
}
