import { useId } from "react";

/*
 * The bulath heppuwa: the brass dish on a turned stem that betel is offered in. Drawn to a rim 200 wide with its
 * middle at 0,0, seen from a little above, so that one looks into it. Leaves are laid on top.
 */

/** Seen from this high, what lies flat is this much shorter from front to back, */
export const FLAT = 0.5;
/** and what stands is this much shorter. */
export const TALL = Math.sqrt(1 - FLAT ** 2);
/** How far the foot reaches below the middle of the rim. */
export const HEPPUWA_DEPTH = 156;

const RIM = 100;
const HOLLOW = 88;
const POINTS = 44;

/** The rim's edge is pressed into small scallops all the way round. */
const RIM_PATH = (() => {
  const at = (i: number, out: number) => {
    const angle = (i / POINTS) * Math.PI * 2;
    return `${(Math.cos(angle) * RIM * out).toFixed(1)} ${(Math.sin(angle) * RIM * FLAT * out).toFixed(1)}`;
  };
  return `${Array.from({ length: POINTS }, (_, i) => `${i === 0 ? `M${at(0, 1)}` : ""}Q${at(i + 0.5, 1.055)} ${at(i + 1, 1)}`).join("")}Z`;
})();

function Brass({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1={-100} x2={100} y1={0} y2={0} gradientUnits="userSpaceOnUse">
      {[["0", "#7a5518"], ["0.16", "#c0913a"], ["0.33", "#f4dc97"], ["0.46", "#d5a748"], ["0.7", "#a97a28"], ["0.86", "#d9b055"], ["1", "#6d4a13"]].map(([offset, colour]) => (
        <stop key={offset} offset={offset} stopColor={colour} />
      ))}
    </linearGradient>
  );
}

export function Heppuwa() {
  const id = useId();
  const brass = `url(#${id})`;
  return (
    <g>
      <defs>
        <Brass id={id} />
        <linearGradient id={`${id}s`} x1={-26} x2={26} y1={0} y2={0} gradientUnits="userSpaceOnUse">
          {[["0", "#6d4a13"], ["0.3", "#e9c878"], ["0.5", "#c89a3f"], ["1", "#644310"]].map(([offset, colour]) => (
            <stop key={offset} offset={offset} stopColor={colour} />
          ))}
        </linearGradient>
        <radialGradient id={`${id}h`} cy="0.62">
          <stop offset="0" stopColor="#a87a2c" />
          <stop offset="1" stopColor="#5f4212" />
        </radialGradient>
      </defs>
      <ellipse cy={134} rx={68} ry={21} fill="#0b1f14" opacity={0.16} />
      <path d="M-54 128C-46 112 -15 116 -12 102H12C15 116 46 112 54 128V133A54 17 0 0 1 -54 133Z" fill={brass} />
      <path d="M-54 128A54 17 0 0 0 54 128" fill="none" stroke="#5a3d0e" strokeOpacity={0.45} strokeWidth={1.2} />
      <path d="M-11 72C-7 78 -8 82 -15 87C-21 92 -17 99 -9 102H9C17 99 21 92 15 87C8 82 7 78 11 72Z" fill={`url(#${id}s)`} />
      <rect x={-16} y={99} width={32} height={6} rx={3} fill={brass} />
      <path d="M-99 6C-90 46 -46 66 -17 71H17C46 66 90 46 99 6Z" fill={brass} />
      {/* Petals beaten into the underside of the bowl. */}
      <path d="M-70 42C-52 54 -28 65 -14 70M-45 50C-33 58 -20 66 -9 70M70 42C52 54 28 65 14 70M45 50C33 58 20 66 9 70M-22 54C-17 60 -9 67 -4 71M22 54C17 60 9 67 4 71" fill="none" stroke="#5a3d0e" strokeOpacity={0.4} strokeWidth={1.1} />
      <rect x={-17} y={68} width={34} height={6} rx={3} fill={brass} />
      <path d={RIM_PATH} fill={brass} />
      <ellipse rx={HOLLOW} ry={HOLLOW * FLAT} fill={`url(#${id}h)`} stroke="#5a3d0e" strokeOpacity={0.5} />
      <path d="M-66 34A94 47 0 0 0 -18 46.2" fill="none" stroke="#fff6d5" strokeOpacity={0.7} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}
