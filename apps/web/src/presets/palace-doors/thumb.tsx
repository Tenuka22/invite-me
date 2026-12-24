import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/cormorant-garamond/latin-700.css";
import type { CSSProperties } from "react";

import { type NameFace, type ThumbArtProps, thumbText } from "../thumb-text";
import { resolveLook } from "./config";
import { type ArchShape, Doorway } from "./doorway";
import { HallPicture } from "./hall";

const FACE: NameFace = { em: 0.47, boxCqw: 80, lineHeight: 0.88, zone: [0.155, 0.375], padCqw: 0 };

/** The card at poster size: the couple's names on the wall of the lit hall, and the date on the carpet. */
export function PalaceThumb({ card, size }: ThumbArtProps) {
  const look = resolveLook(card.look);
  const { name1, name2, date, nameStyle } = thumbText(card, size, FACE);
  return (
    <div
      className={`pw-${look.backdrop} absolute inset-0 overflow-hidden`}
      style={{ "--hu": "calc(100cqw / 390)", isolation: "isolate", background: "var(--field)", fontFamily: '"Cormorant Garamond", Georgia, serif' } as CSSProperties}
    >
      {/* The foot of the hall's arch stands here. */}
      <div className="absolute inset-x-0 top-0" style={{ height: "69%" }}>
        <HallPicture backdrop={look.backdrop!} />
      </div>
      <Doorway shape={look.arch as ArchShape} />
      <p className="absolute inset-x-[10%] grid content-center text-center font-bold" style={{ ...nameStyle, top: "15.5%", height: "22%", lineHeight: 0.88, letterSpacing: "-0.02em", color: "var(--name)" }}>
        <span>
          {name1} <i style={{ color: "var(--amp)", fontWeight: 500 }}>&amp;</i> {name2}
        </span>
      </p>
      <p className="absolute inset-x-0 text-center font-bold" style={{ top: "80%", fontSize: "max(12px, 11.5cqw)", lineHeight: 1, color: "#ffe6b0", textShadow: "0 1px 3px rgb(0 0 0 / 0.6)" }}>
        {date}
      </p>
    </div>
  );
}
