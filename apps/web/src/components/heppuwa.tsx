import { useId } from "react";

/*
 * The bulath heppuwa: the brass dish on a turned stem that betel is offered in. Drawn to a rim 200 wide with its
 * middle at 0,0, in two parts so that leaves can stand inside: the hollow behind them, the dish and foot in front.
 */

/** How far the foot reaches below the middle of the rim. */
export const HEPPUWA_DEPTH = 116;

const RIM = { x: 100, y: 17 };
const HOLLOW = { x: 88, y: 12.5 };
const POINTS = 44;

/** The rim's edge is pressed into small scallops all the way round. `half` keeps only the near side. */
function rim(half = false) {
  const steps = half ? POINTS / 2 : POINTS;
  const at = (i: number, out: number) => {
    const angle = (i / POINTS) * Math.PI * 2;
    return `${(Math.cos(angle) * RIM.x * out).toFixed(1)} ${(Math.sin(angle) * RIM.y * out).toFixed(1)}`;
  };
  return Array.from({ length: steps }, (_, i) => `${i === 0 ? `M${at(0, 1)}` : ""}Q${at(i + 0.5, 1.055)} ${at(i + 1, 1)}`).join("");
}
const HOLLOW_PATH = `M${-HOLLOW.x} 0A${HOLLOW.x} ${HOLLOW.y} 0 0 0 ${HOLLOW.x} 0`;

function Brass({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1={-100} x2={100} y1={0} y2={0} gradientUnits="userSpaceOnUse">
      {[["0", "#7a5518"], ["0.16", "#c0913a"], ["0.33", "#f4dc97"], ["0.46", "#d5a748"], ["0.7", "#a97a28"], ["0.86", "#d9b055"], ["1", "#6d4a13"]].map(([offset, colour]) => (
        <stop key={offset} offset={offset} stopColor={colour} />
      ))}
    </linearGradient>
  );
}

/** The far side of the rim and the hollow of the dish. Goes under the leaves. */
export function HeppuwaBack() {
  const id = useId();
  return (
    <g>
      <defs>
        <Brass id={id} />
      </defs>
      <path d={`${rim()}Z`} fill={`url(#${id})`} />
      <ellipse rx={HOLLOW.x} ry={HOLLOW.y} fill="#5f4212" />
      <path d={`M${-HOLLOW.x} 0A${HOLLOW.x} ${HOLLOW.y} 0 0 1 ${HOLLOW.x} 0`} fill="none" stroke="#f0d38a" strokeOpacity={0.55} strokeWidth={1.2} />
    </g>
  );
}

/** The bowl, the turned stem, the foot, and the near side of the rim. Goes over the stems of the leaves. */
export function HeppuwaFront() {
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
      </defs>
      <ellipse cy={HEPPUWA_DEPTH - 4} rx={62} ry={6} fill="#0b1f14" opacity={0.16} />
      <path d="M-94 6C-82 27 -44 37 -17 41H17C44 37 82 27 94 6Z" fill={brass} />
      {/* Petals beaten into the underside of the bowl. */}
      <path d="M-70 19C-52 24 -28 34 -14 40M-45 21C-33 27 -20 35 -9 40M-22 22C-17 28 -9 36 -4 41M70 19C52 24 28 34 14 40M45 21C33 27 20 35 9 40M22 22C17 28 9 36 4 41M0 22V41" fill="none" stroke="#5a3d0e" strokeOpacity={0.4} strokeWidth={1.1} />
      <path d="M-11 44C-7 51 -8 55 -15 60C-21 65 -17 73 -9 76H9C17 73 21 65 15 60C8 55 7 51 11 44Z" fill={`url(#${id}s)`} />
      <rect x={-17} y={39.5} width={34} height={5.5} rx={2.75} fill={brass} />
      <path d="M-12 78C-15 90 -45 90 -52 107H52C45 90 15 90 12 78Z" fill={brass} />
      <path d="M-38 96C-20 91.5 20 91.5 38 96" fill="none" stroke="#5a3d0e" strokeOpacity={0.45} strokeWidth={1.2} />
      <rect x={-16} y={74.5} width={32} height={5.5} rx={2.75} fill={brass} />
      <path d="M-55 106.5H55C57 110 55 112.5 52 112.5H-52C-55 112.5 -57 110 -55 106.5Z" fill={brass} />
      <path d={`${rim(true)}L${-HOLLOW.x} 0${HOLLOW_PATH.replace(/^M[^A]*/, "")}Z`} fill={brass} fillRule="evenodd" />
      <path d={HOLLOW_PATH} fill="none" stroke="#5a3d0e" strokeOpacity={0.5} strokeWidth={1} />
      <path d="M-62 14.5A100 17 0 0 0 -14 17.8" fill="none" stroke="#fff6d5" strokeOpacity={0.7} strokeWidth={1.4} strokeLinecap="round" />
    </g>
  );
}
