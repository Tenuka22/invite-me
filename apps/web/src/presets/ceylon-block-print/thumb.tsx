import "@fontsource/eczar/latin-700.css";
import "@fontsource/rakkas/latin-400.css";

import type { CSSProperties } from "react";

import { type NameFace, thumbText, type ThumbArtProps } from "../thumb-text";
import { Block, Cloth, Hansa } from "./cloth";
import { resolveLook } from "./config";

/** Rakkas is narrow, so the shared size limit leaves room to spare: names are measured, and set, this much larger. */
const BIG = 1.22;
const FACE: NameFace = { em: 0.5 * BIG, boxCqw: 84, lineHeight: 0.96 * BIG, zone: [0.27, 0.64], padCqw: 2 };

/** Posters are pictures: the block lies where the opening leaves it. */
const REST = {
  "--rest": "translate3d(3%, 1%, 0) rotateX(15deg) rotateY(-12deg) rotateZ(-6deg)",
  "--near": "translate(5%, 5%) rotate(-6deg)",
  "--far": "translate(9%, 12%) rotate(-6deg)",
  right: "0.5cqw",
  top: "3.4cqw",
} as CSSProperties;

/** The printed cloth at poster size: one pair of birds, the block about to print the next, the names, and the border. */
export function CeylonThumb({ card, size }: ThumbArtProps) {
  const { palette } = resolveLook(card.look);
  const { name1, name2, date, nameStyle } = thumbText(card, size, FACE);
  return (
    <div
      className="bp bp-table absolute inset-0 overflow-hidden"
      data-palette={palette}
      style={{ "--c": "42.5cqw", "--ph": "25cqw", color: "var(--text)" } as CSSProperties}
    >
      <div className="absolute" style={{ inset: "3cqw 2.6cqw 8.5cqw" }}>
        <Cloth />
        <div className="absolute" style={{ left: "4cqw", top: "5.5cqw" }}>
          <Hansa />
        </div>
        <i className="bp-beads absolute" style={{ insetInline: "2px", top: "40.5cqw" }} />
        <div className="absolute grid content-center gap-[4.5cqw]" style={{ inset: "44cqw 5.5cqw 27cqw" }}>
          <p className="bp-worn" style={{ ...nameStyle, fontSize: `calc(${nameStyle.fontSize} * ${BIG})`, lineHeight: 0.96, paddingBottom: "0.22em", marginBottom: "-0.22em" }}>
            {name1} &amp; {name2}
          </p>
          <p style={{ fontFamily: "Eczar, Georgia, serif", fontWeight: 700, fontSize: "max(12px, 11cqw)", lineHeight: 1 }}>{date}</p>
        </div>
        <i className="bp-panel absolute" style={{ insetInline: "2px", bottom: "1cqw" }} />
        <div className="bp-block" style={REST}>
          <Block still />
        </div>
      </div>
    </div>
  );
}
