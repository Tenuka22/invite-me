import "@fontsource/playfair-display/latin-500-italic.css";
import "@fontsource/playfair-display/latin-600.css";

import { type NameFace, type ThumbArtProps, thumbText } from "../thumb-text";
import { resolveLook } from "./config";
import { Headpiece, Necklaces, Padakkam } from "./jewellery";
import { Paper } from "./paper";

/** Word colours on each paper, the same as the card's tone. The jewellery takes its own from the `kb-*` classes. */
const INK: Record<string, { names: string; amp: string; date: string }> = {
  ivory: { names: "#7a2331", amp: "#b0862f", date: "#7a5612" },
  rose: { names: "#8a2a3a", amp: "#a5793a", date: "#7a4f16" },
  midnight: { names: "#e8c46a", amp: "#d6b05a", date: "#ecc96f" },
  emerald: { names: "#e8c46a", amp: "#d6b05a", date: "#ecc96f" },
};
const STONES: Record<string, string> = { ruby: "kb-ruby", sapphire: "kb-sapphire", pearl: "kb-pearl-stones" };
const FACE: NameFace = { em: 0.54, boxCqw: 86, lineHeight: 0.9, zone: [0.23, 0.56], padCqw: 0 };

/** The card at poster size: headpiece, the couple, the necklaces and the date. */
export function GoldenThumb({ card, size }: ThumbArtProps) {
  const look = resolveLook(card.look);
  const ink = INK[look.backdrop]!;
  const { name1, name2, date, nameStyle } = thumbText(card, size, FACE);
  return (
    <div
      className={`kb-${look.backdrop} ${STONES[look.gem!]} gp-poster absolute inset-0 isolate overflow-hidden`}
      style={{ background: "var(--paper)", color: ink.names, fontFamily: '"Playfair Display", Georgia, serif' }}
    >
      <Paper />
      <Headpiece />
      <p className="absolute inset-x-[8%] grid content-center text-center font-semibold" style={{ ...nameStyle, top: "21%", bottom: "42%", lineHeight: 0.9, letterSpacing: "-0.02em" }}>
        <span>
          {name1} <i style={{ color: ink.amp, fontWeight: 500 }}>&amp;</i> {name2}
        </span>
      </p>
      <div className="absolute inset-x-0" style={{ top: "57%" }}>
        <Necklaces light={look.strands === "three"} />
        <div className="absolute left-1/2 -translate-x-1/2" style={{ top: "18cqw", width: "31cqw" }}>
          <Padakkam />
          <b aria-hidden className="absolute inset-0 grid place-items-center" style={{ fontSize: "12cqw", lineHeight: 1, fontVariantNumeric: "lining-nums", color: "#5d1220" }}>
            {Number(card.date.slice(8, 10))}
          </b>
        </div>
      </div>
      <p className="absolute inset-x-0 text-center font-semibold" style={{ bottom: "4%", fontSize: "max(12px, 10cqw)", lineHeight: 1, color: ink.date }}>
        {date}
      </p>
    </div>
  );
}
