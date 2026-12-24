import "@fontsource/gloock/latin-400.css";

import { type NameFace, thumbText, type ThumbArtProps } from "../thumb-text";
import { resolveLook } from "./config";
import { Lake, Lamp } from "./scene";

const FACE: NameFace = { em: 0.56, boxCqw: 88, lineHeight: 1, zone: [0.06, 0.38], padCqw: 0 };

/** The card at poster size: the same paper theatre, with the names on the sky and the date on the near water. */
export function BeiraThumb({ card, size }: ThumbArtProps) {
  const { name1, name2, date, nameStyle } = thumbText(card, size, FACE);
  return (
    <div
      className={`bd-hour bd-hour-${resolveLook(card.look).hour} absolute inset-0 overflow-hidden text-center`}
      style={{ background: "var(--s0)", color: "#fff4de", fontFamily: "Gloock, Georgia, serif" }}
    >
      <div className="bd-set" style={{ position: "absolute", insetInline: 0, bottom: "24cqw", height: "84cqw" }}>
        <Lake detail={size === "lg"}>
          <div className="bd-plane">
            {[9, 71].map((x) => (
              <span key={x} className="bd-lamp" style={{ left: `${x}%`, top: "95%" }}>
                <Lamp />
              </span>
            ))}
          </div>
        </Lake>
      </div>
      <div className="absolute inset-x-[6%] grid place-content-center" style={{ top: "6%", height: "32%" }}>
        <p style={{ ...nameStyle, lineHeight: 1, letterSpacing: "-0.012em", textShadow: "0.03em 0.045em 0.04em var(--shade)" }}>
          {name1} &amp; {name2}
        </p>
      </div>
      <p className="absolute inset-x-0" style={{ bottom: "8.5cqw", fontSize: "max(12px, 10.5cqw)", lineHeight: 1 }}>
        {date}
      </p>
    </div>
  );
}
