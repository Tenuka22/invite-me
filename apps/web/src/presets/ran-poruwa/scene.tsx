import { at } from "../scene";
import { BOWL, Bowl, HANDS, Hands, KENDI, Kendi } from "./pour";

/** One unit of the drawing on the card. */
const S = 0.84;
const LEFT = 195 - 195 * S;
const TOP = 508;
const place = (x: number, y: number, { w, h }: { w: number; h: number }) => at(LEFT + x * S, TOP + y * S, w * S, h * S);

/** A row of petals, as turned on a lacquered post. */
export function LacBand({ id }: { id: string }) {
  return (
    <svg className="rp-lac" width="100%" height="100%">
      <pattern id={id} width={26} height={34} patternUnits="userSpaceOnUse">
        <rect width={26} height={34} fill="#1c1213" />
        <rect width={26} height={4} fill="#f2b632" />
        <rect y={27} width={26} height={7} fill="#f2b632" />
        <path d="M13 6C20 12 21 19 13 25C5 19 6 12 13 6Z" fill="#f2b632" />
        <path d="M13 11C16 15 16 18 13 21C10 18 10 15 13 11Z" fill="#b3251b" />
        <path d="M0 8C5 13 5 19 0 25M26 8C21 13 21 19 26 25" fill="none" stroke="#f2b632" strokeWidth={2.4} />
      </pattern>
      <rect width="100%" height={34} fill={`url(#${id})`} />
    </svg>
  );
}

/** Water poured from a golden kendi over the two little fingers that have just been tied together. */
export function RanScene() {
  return (
    <>
      <div className="rp-pour">
        <div className="sc-at rp-kendi" style={place(198, -4, KENDI)}>
          <Kendi tilt="poured" />
        </div>
        <svg viewBox="0 0 390 300" className="sc-at" style={place(0, 0, { w: 390, h: 300 })}>
          <path className="rp-water" pathLength={1} d="M200 64C192 90 195 120 195 282" />
          <path className="rp-glint" d="M200 66C192 92 195 122 195 280" />
        </svg>
      </div>
      <div className="sc-at" style={place(110, 270, BOWL)}>
        <Bowl />
      </div>
      <div className="sc-at" style={place(0, 112, HANDS)}>
        <Hands />
      </div>
    </>
  );
}

export const RanBack = () => (
  <div className="rp-top">
    <LacBand id="rp-top" />
  </div>
);
