import { at } from "../scene";
import { type Band, Bands, threadsOf } from "./weave";
import "./dumbara.css";

/** Stitches across the card, and enough of them to cross the widest screen. */
const ACROSS = 78;
const WIDE = 520;
const HEAD: readonly Band[] = ["small", "line"];
const FOOT: readonly Band[] = ["line", "teeth", "elephants", "line", "lozenge", "line", "birds", "line", "lozenge", "line"];

const Cloth = ({ bands, id }: { bands: readonly Band[]; id: string }) => (
  <svg viewBox={`${(WIDE - ACROSS) / 2} 0 ${ACROSS} ${threadsOf(bands)}`} preserveAspectRatio="xMidYMin meet">
    <Bands bands={bands} columns={WIDE} id={id} />
  </svg>
);

/** The plain weave the words are on, a border over it, and the selvedge down both sides. */
export function DumbaraBack() {
  return (
    <>
      <i className="dm-plain" />
      <i className="dm-selvedge" />
      <div className="dm-head">
        <Cloth bands={HEAD} id="dm-h" />
      </div>
    </>
  );
}

/** The end of the cloth: elephants and birds between rows of lozenges. */
export function DumbaraScene() {
  return (
    <div className="sc-at dm-foot" style={at(0, 600, 390, threadsOf(FOOT) * 5)}>
      <Cloth bands={FOOT} id="dm-f" />
    </div>
  );
}
