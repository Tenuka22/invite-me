import type { CSSProperties, ReactNode } from "react";

import "./sandakada.css";

/*
 * The moonstone at the foot of the steps, the threshold two people cross together. Five rings, each cut whole and turning on
 * its own: flames, elephants, a vine, hansa, and the lotus. Drawn on a circle of 200 round 0, 0.
 */

/** `count` copies round the circle. Each is drawn standing on the ring at the top, its foot towards the middle. */
const round = (count: number, node: ReactNode) => Array.from({ length: count }, (_, i) => <g key={i} transform={`rotate(${(i * 360) / count})`}>{node}</g>);

const Elephant = () => (
  <g transform="translate(-22 -166) scale(1.1)">
    <path className="sk-pale" d="M3 15C2 6 9 2 17 2C22 2 25 3 28 5C31 1 38 2 40 7C42 12 40 17 41 23C41.500 27 39 30 36.500 29C35 28.500 36 27 37 26.500C37.500 23 36.500 20 35 18C33 21 30 21.500 28.500 20.500L29 33H23L22 24.500C19 25.500 16 25.500 13.500 24.500L13 33H7L6 23C4 21 3 18 3 15Z" />
    <path className="sk-dark-line" d="M29.500 6C26 8 26 15 30 17.500M36.500 9.500h.6" />
    <path className="sk-hot" d="M9 3.600C13 1.600 19 1.600 23 3L22 15C18 17 13 17 9.500 15Z" />
    <path className="sk-dark-line" d="M10.500 6.500H22M10 11H22" />
    <path className="sk-line" d="M3 13C0 15 0 20 1 23" />
  </g>
);
const Hansa = () => (
  <g transform="translate(-14 -101) scale(1.05)">
    <path className="sk-pale" d="M1 13C5 8 10 9 14 10C16 9 15 5 17 2.500C19 0 23.500.5 24 4L28 5.500L23.500 6.800C23 10 22 15 18 18C13 21 5 20 1 13Z" />
    <path className="sk-hot" d="M5 13C9 11 13 12 16 14C13 17 8 17 5 13Z" />
    <path className="sk-line" d="M12 20v4.500h3M16 19v4.500h3" />
  </g>
);

/** From the rim inwards: how many times its figure repeats, which is how far it may turn and look the same, and the drawing. */
export const RINGS: readonly { name: string; repeats: number; art: ReactNode }[] = [
  {
    name: "flames",
    repeats: 48,
    art: (
      <>
        <circle r={200} className="sk-dark" />
        <circle r={197} className="sk-hot" />
        {round(48, <path className="sk-gold" d="M-10-174C-11-184-4-187-3-195C4-190 9-184 7-174Z" />)}
        {round(48, <path className="sk-hot" d="M-4-174C-4-180 0-181 0-186C4-182 4-178 3-174Z" />)}
        <circle r={174} className="sk-dark" />
        <circle r={171} fill="none" className="sk-beads" strokeDasharray="0.1 7.462" />
      </>
    ),
  },
  { name: "elephants", repeats: 18, art: <><circle r={168} className="sk-dark" />{round(18, <Elephant />)}</> },
  {
    name: "vine",
    repeats: 20,
    art: (
      <>
        <circle r={126} className="sk-gold" />
        {round(20, (
          <>
            <path className="sk-dark-stroke" d="M-19.500-114C-12-126-6-122 0-114.500C6-106 12-103 17.500-112.600" />
            <path className="sk-dark" d="M-9-119C-6-113-9-108-14-106C-15-112-13-116-9-119ZM8-109C8-116 12-120 17-121C17-115 13-110 8-109Z" />
            <circle cx={-3} cy={-107} r={2.6} className="sk-hot" />
          </>
        ))}
        <circle r={104.500} fill="none" className="sk-rule" />
      </>
    ),
  },
  { name: "hansa", repeats: 16, art: <><circle r={102} className="sk-dark" />{round(16, <Hansa />)}</> },
  {
    name: "lotus",
    repeats: 16,
    art: (
      <>
        <circle r={74} className="sk-hot" />
        <circle r={71} fill="none" className="sk-beads" strokeDasharray="0.1 6.971" />
        {round(16, <path className="sk-gold" d="M0-24C-14-36-13-56 0-67C13-56 14-36 0-24Z" transform="rotate(11.250)" />)}
        {round(16, <path className="sk-pale" d="M0-22C-12-34-11-52 0-62C11-52 12-34 0-22Z" />)}
        {round(16, <path className="sk-dark-line" d="M0-30V-52" />)}
        <circle r={27} className="sk-dark" />
        <circle r={22} className="sk-gold" />
        {round(10, <circle cy={-14} r={2.4} className="sk-dark" />)}
        <circle r={5} className="sk-hot" />
      </>
    ),
  },
];

/** The stone on the card: every ring a sheet of its own, so turning it costs the phone nothing. */
export function Moonstone() {
  return RINGS.map(({ name, repeats, art }, i) => (
    <svg key={name} viewBox="-200 -200 400 400" className="sk-ring" style={{ "--turn": `${(i % 2 ? -360 : 360) / repeats}deg`, "--time": `${14 + i * 3}s` } as CSSProperties}>
      {art}
    </svg>
  ));
}
