import { at } from "../scene";
import { BOX, Lamissi, Nilame } from "./couple";

/** How large they stand on the card, and how far from its middle, so their foreheads just meet. */
const SIZE = 1.04;
const w = BOX.w * SIZE;
const h = BOX.h * SIZE;
const TOP = 470;
const REACH = 243 * SIZE;

/** The hills round Kandy, one behind another. */
export const Hills = () => (
  <svg viewBox="0 0 390 300" preserveAspectRatio="none" className="gd-hills">
    <path d="M0 96C40 60 66 66 96 90C130 40 168 20 206 58C236 86 262 74 292 40C330 10 366 40 390 66V300H0Z" fill="var(--gd-far)" />
    <path d="M0 170C46 130 90 140 128 166C176 196 220 130 270 134C322 138 352 176 390 160V300H0Z" fill="var(--gd-hill)" />
  </svg>
);

export function GoldenScene() {
  return (
    <>
      <div className="sc-at gd-lamissi" style={at(195 - (BOX.w * SIZE - REACH), TOP, w, h)}>
        <Lamissi />
      </div>
      <div className="sc-at gd-nilame" style={at(195 - REACH, TOP, w, h)}>
        <Nilame />
      </div>
    </>
  );
}
