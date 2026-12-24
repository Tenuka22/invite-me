import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/cormorant-garamond/latin-600.css";

import { type NameFace, type ThumbArtProps, thumbText } from "../thumb-text";
import { resolveLook } from "./config";
import { type ArchShape, Doorway } from "./doorway";

/** Word colours on each paper, the same as the card's tone. The wall takes its own from the `pw-*` class. */
const INK: Record<string, { names: string; amp: string; date: string }> = {
  ivory: { names: "#7a2331", amp: "#b0862f", date: "#7a5612" },
  rose: { names: "#8a2a3a", amp: "#a5793a", date: "#7a4f16" },
  midnight: { names: "#e8c46a", amp: "#d6b05a", date: "#ecc96f" },
  emerald: { names: "#e8c46a", amp: "#d6b05a", date: "#ecc96f" },
};
const FACE: NameFace = { em: 0.5, boxCqw: 80, lineHeight: 0.92, zone: [0.27, 0.72], padCqw: 0 };

/** The card at poster size: the couple under the arch, with the date. */
export function PalaceThumb({ card, size }: ThumbArtProps) {
  const look = resolveLook(card.look);
  const ink = INK[look.backdrop]!;
  const { name1, name2, date, nameStyle } = thumbText(card, size, FACE);
  return (
    <div
      className={`pw-${look.backdrop} absolute inset-0 overflow-hidden`}
      style={{ background: "var(--paper)", color: ink.names, fontFamily: '"Cormorant Garamond", Georgia, serif' }}
    >
      <Doorway shape={look.arch as ArchShape} />
      <div className="absolute inset-x-[10%] grid content-center gap-[7cqw] text-center" style={{ top: "24%", bottom: "8%" }}>
        <p className="font-semibold" style={{ ...nameStyle, lineHeight: 0.92, letterSpacing: "-0.02em" }}>
          {name1} <i style={{ color: ink.amp, fontWeight: 500 }}>&amp;</i> {name2}
        </p>
        <p className="font-semibold" style={{ fontSize: "max(12px, 11cqw)", lineHeight: 1, color: ink.date }}>
          {date}
        </p>
      </div>
    </div>
  );
}
