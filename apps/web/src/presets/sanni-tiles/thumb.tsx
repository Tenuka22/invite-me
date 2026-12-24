import "@fontsource/gemunu-libre/latin-800.css";

import { type NameFace, thumbText, type ThumbArtProps } from "../thumb-text";
import { resolveLook } from "./config";
import "./tiles.css";
import { TileWall } from "./wall";

/** Average width of a capital, in em, and the room for a line of them, in cqw. */
const EM = 0.54;
const LINE = 86;
/** The face is narrow, so it is set larger than the shared sizes; they are worked out for letters this much bigger. */
const LARGER = 1.3;
const FACE: NameFace = { em: EM * LARGER, boxCqw: LINE, lineHeight: 0.92 * LARGER, zone: [0.25, 0.68], padCqw: 0 };

/** The wall at poster size: tiles on top, the names in raised letters, the date on its plate. */
export function SanniThumb({ card, size }: ThumbArtProps) {
  const { name1, name2, date, nameStyle } = thumbText(card, size, FACE);
  const [day, ...rest] = date.split(" ");
  // "&" stays on the line of the second name, as on the card, so that line must fit too.
  const second = LINE / ((name2.split(" ")[0]!.length + 1.3) * EM);
  return (
    <div className="st-poster" data-palette={resolveLook(card.look).palette}>
      <div className="st-frieze">
        <TileWall rows={2} faces={[3]} still />
      </div>
      <i className="st-rope" />
      <div className="st-head">
        <p className="st-poster-names" style={{ ...nameStyle, display: "block", overflow: "visible", fontSize: `clamp(${nameStyle.fontSize}, ${second.toFixed(1)}cqw, ${nameStyle.fontSize} * ${LARGER})` }}>
          {name1} <span style={{ color: "var(--amp)" }}>&amp;</span>
          {`\u00a0${name2}`}
        </p>
      </div>
      <i className="st-rope" />
      <div className="st-lower">
        <TileWall rows={4} from={2} faces={[17]} still />
        <div className="st-plate">
          <p className="st-poster-date">
            <span className="st-poster-day">{day}</span>
            <span>
              {rest.map((part) => (
                <span key={part} className="block">
                  {part}
                </span>
              ))}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
