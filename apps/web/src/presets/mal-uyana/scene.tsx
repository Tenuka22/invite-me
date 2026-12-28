import type { CSSProperties, ReactNode } from "react";

import { at } from "../scene";
import "./mal.css";

/*
 * Every sheet is drawn on the same 390 x 300 piece of the card, from y = 510 to its foot at 810, and stands a little in
 * front of the one before. A sheet has a pale cut edge and throws its shadow on what is behind it (mal.css).
 */

/** The wall and the arched niche in it, with the sky at its back. */
export function MalBack() {
  return (
    <>
      <i className="mal-wall" />
      <i className="mal-niche" />
    </>
  );
}

/** One sheet of paper: which way it comes in (in card units) and when. */
function Sheet({ name, x = 0, y = 0, wait, children }: { name: string; x?: number; y?: number; wait: number; children: ReactNode }) {
  return (
    <div className={`sc-at mal-sheet mal-${name}`} style={at(0, 510, 390, 300, { "--fx": x, "--fy": y, "--in": `${wait}s` })}>
      <svg viewBox="0 510 390 300">{children}</svg>
    </div>
  );
}

/** The leafy edge of a tree: rounded lobes all the way round an oval. */
function crown(cx: number, cy: number, rx: number, ry: number, lobes: number, turn = 0) {
  const point = (i: number) => {
    const a = turn + (i / lobes) * Math.PI * 2;
    const r = 1 + 0.1 * Math.sin(i * 2.4);
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r] as const;
  };
  let d = `M${point(0).map((n) => n.toFixed(1)).join(" ")}`;
  for (let i = 1; i <= lobes; i++) {
    const [[ax, ay], [bx, by]] = [point(i - 1), point(i)];
    const r = (Math.hypot(bx - ax, by - ay) * 0.56).toFixed(1);
    d += `A${r} ${r} 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)}`;
  }
  return `${d}Z`;
}

const FAR = [crown(52, 590, 46, 50, 15), crown(28, 650, 40, 38, 13, 1), crown(82, 634, 27, 27, 11, 2)];

function Tree() {
  return (
    <>
      <path d="M50 800C56 740 50 700 46 650L58 610 64 652C62 700 68 750 74 800Z" fill="#8d7359" />
      <path d="M56 690C68 676 76 664 80 646L85 650C82 672 74 690 60 704Z" fill="#8d7359" />
      {FAR.map((d, i) => (
        <path key={d} d={d} fill={["#8fa47e", "#7f966f", "#a3b48f"][i]} />
      ))}
      <g className="mal-vein">
        <path d="M54 640C52 610 54 585 52 560M53 615L36 598M53 605L72 586M30 676C30 655 28 640 30 626M82 652V622" />
      </g>
    </>
  );
}

const COLUMNS = [112, 146, 233, 267] as const;

/** A flower seen from the front: petals round a heart. */
function Flower({ x, y, size, fill, heart = "#e2b45f" }: { x: number; y: number; size: number; fill: string; heart?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} strokeWidth={1 / size}>
      {[0, 72, 144, 216, 288].map((turn) => (
        <path key={turn} d="M0 0C-6-2-7-9 0-11C7-9 6-2 0 0Z" transform={`rotate(${turn})`} fill={fill} />
      ))}
      <circle r={2.6} fill={heart} />
    </g>
  );
}

/** Along the front of the dome, hanging in two swags. */
const GARLAND = Array.from({ length: 21 }, (_, i) => {
  const t = i / 20;
  return { x: 116 + t * 158, y: 641 + Math.abs(Math.sin(t * Math.PI * 2)) * 13, size: 0.52 + (i % 3) * 0.1, fill: ["#fffaf0", "#f3cdbf", "#fbe9d6"][i % 3]! };
});
const BED = Array.from({ length: 11 }, (_, i) => ({ x: 28 + ((i * 29) % 84), y: 754 + ((i * 17) % 42), size: 0.75 + (i % 3) * 0.22, fill: ["#fff8ec", "#f0bfb0", "#f8ddcd", "#fff8ec"][i % 4]! }));

function Bed() {
  return (
    <>
      <path d={crown(48, 804, 62, 34, 17, 0.3)} fill="#869d72" />
      <path d={crown(22, 778, 30, 34, 11)} fill="#9bae86" />
      {[36, 60, 92].map((x, i) => (
        <g key={x} transform={`translate(${x} ${736 - i * -9}) rotate(${i * 7 - 6})`}>
          <path d="M-.8 46L0-22 .8 46Z" fill="#6f875e" />
          {Array.from({ length: 8 }, (_, k) => (
            <circle key={k} cx={k % 2 ? 3 : -3} cy={-24 + k * 5.4} r={2.2 + k * 0.28} fill={k % 3 ? "#8ba7c9" : "#a9bfda"} strokeWidth={0.6} />
          ))}
        </g>
      ))}
      {BED.map((flower) => (
        <Flower key={`${flower.x}-${flower.y}`} {...flower} />
      ))}
    </>
  );
}

const flip = "translate(390) scale(-1 1)";

/** The bride in an osariya with a long fall, and the groom, hand in hand. */
function Couple() {
  return (
    <>
      {/* Groom */}
      <path d="M202 700L203 757H212L214 716 218 757H227L227 700Z" fill="#cfc4b2" />
      <path d="M201 757h12v4h-14ZM217 757h11l2 4h-13Z" fill="#6b5442" />
      <path d="M206 668C199 671 198 680 199 690L200 717H229L230 690C231 680 230 671 223 668L215 672Z" fill="#efe5d3" />
      <path d="M211 669L215 684 219 669 215 672Z" fill="#fffdf8" />
      <path d="M215 684V716M209 700h-5M221 700h5" className="mal-line" />
      <path d="M224 671C231 676 234 690 232 706L227 707C227 694 225 686 221 680Z" fill="#e6dac5" />
      <path d="M205 672C198 682 194 692 189 700L193 704C200 698 206 690 209 681Z" fill="#e6dac5" />
      <path d="M212 660h6v10h-6Z" fill="#b98463" />
      <path d="M207 651C207 643 222 643 222 652C222 660 219 664 214 664C209 664 207 659 207 651Z" fill="#c69170" />
      <path d="M206 652C203 640 214 637 219 640C226 641 225 651 222 655C221 649 217 647 211 647C208 648 207 650 206 652Z" fill="#3b2b22" />
      <circle cx={222} cy={679} r={2} fill="#d98f86" strokeWidth={0.5} />
      {/* Bride */}
      <path d="M172 700C168 724 160 742 146 758C160 763 184 763 193 760C191 738 190 718 188 700Z" fill="#fffaf0" />
      <path d="M172 676C163 700 156 730 136 757C142 760 150 761 156 759C168 738 174 712 178 684Z" fill="#fff3e4" />
      <path d="M170 674C167 684 170 694 172 702H189C190 692 190 683 187 674L179 671Z" fill="#f6e4cf" />
      <path d="M172 674C178 684 185 692 189 701L188 706C180 700 173 690 170 680Z" fill="#fffaf0" />
      <path d="M172 701C178 704 184 704 190 701M176 706C176 726 172 744 166 758M183 706C185 726 185 744 184 759M158 734C152 744 147 752 142 757" className="mal-line is-gold" />
      <path d="M185 676C190 684 192 692 193 699L189 703C185 697 183 690 181 683Z" fill="#c69170" />
      <path d="M177 664h6v10h-6Z" fill="#b98463" />
      <path d="M173 656C173 648 187 647 187 656C187 664 184 668 180 668C176 668 173 663 173 656Z" fill="#cf9a78" />
      <path d="M187 654C187 645 176 643 171 649C164 648 162 658 168 661C171 662 173 660 173 657C176 655 181 651 187 654Z" fill="#33241d" />
      <Flower x={167} y={655} size={0.42} fill="#fffaf0" />
      <Flower x={171} y={649} size={0.34} fill="#f3cdbf" />
      <path d="M176 673C178 677 183 677 185 673" className="mal-line is-gold" />
      {/* Her bouquet, between them */}
      <Flower x={189} y={707} size={0.55} fill="#fffaf0" />
      <Flower x={194} y={704} size={0.5} fill="#f0bfb0" />
      <Flower x={193} y={711} size={0.5} fill="#f8ddcd" />
    </>
  );
}

/** Where a petal starts, how far it drifts, and when. */
const PETALS = [
  [70, 0, 11],
  [128, 4.5, 9],
  [232, 2, 12],
  [298, 6, 10],
  [338, 8.5, 13],
] as const;

export function MalScene() {
  return (
    <div className="mal-box">
      <Sheet name="hills" y={26} wait={0.5}>
        <path d="M0 690C40 664 74 672 108 684C150 652 196 654 232 680C272 658 330 656 390 688V810H0Z" fill="#c3cbbb" />
        <path d="M0 708C60 688 120 700 176 702C240 690 320 690 390 706V810H0Z" fill="#aebda1" />
      </Sheet>
      <Sheet name="lake" y={30} wait={0.7}>
        <path d="M0 716C90 710 300 710 390 716V810H0Z" fill="#c5d6da" />
        <path d="M92 726h44M250 724h52M168 735h36M286 740h40M60 742h50" className="mal-glint" />
        <path d="M0 752C100 738 290 738 390 752V810H0Z" fill="#c9cfa4" />
      </Sheet>
      <Sheet name="trees" x={-90} wait={0.95}>
        <Tree />
      </Sheet>
      <Sheet name="trees" x={90} wait={1.05}>
        <g transform={flip}>
          <Tree />
        </g>
      </Sheet>
      <Sheet name="floor" y={70} wait={1.3}>
        <path d="M66 772C66 754 324 754 324 772V786C324 804 66 804 66 786Z" fill="#dccfb9" />
        <path d="M66 772C66 754 324 754 324 772C324 790 66 790 66 772Z" fill="#f3ead9" />
        <path d="M88 760C88 746 302 746 302 760V766C302 780 88 780 88 766Z" fill="#e2d6c1" />
        <path d="M88 760C88 746 302 746 302 760C302 774 88 774 88 760Z" fill="#fbf4e6" />
      </Sheet>
      <Sheet name="house" y={-210} wait={1.6}>
        {COLUMNS.map((x, i) => (
          <g key={x} transform={i === 1 || i === 2 ? "translate(0 -4)" : undefined}>
            <path d={`M${x} 644h11l-1 108h-9Z`} fill={i === 1 || i === 2 ? "#e4d8c4" : "#fbf4e6"} />
            <path d={`M${x + 3.5} 650v96M${x + 7.2} 650v96`} className="mal-line" />
            <path d={`M${x - 3} 750h17v8h-17ZM${x - 2.500} 640h16v6h-16Z`} fill="#f3e8d5" />
          </g>
        ))}
        <path d="M118 632C118 588 150 562 195 556C240 562 272 588 272 632Z" fill="#fbf4e6" />
        <path d="M195 556C176 570 162 600 160 632H195Z" fill="#efe3cf" />
        <path d="M195 556C214 570 228 600 230 632H195Z" fill="#f7eedd" />
        <path d="M139 632C141 600 162 572 195 556C228 572 249 600 251 632" className="mal-line" fill="none" />
        <path d="M104 630H286L282 643H108Z" fill="#f3e8d5" />
        <path d="M110 636.500H280" className="mal-line" />
        <path d="M195 541C193 546 190 548 190 552C190 556 192 558 195 558C198 558 200 556 200 552C200 548 197 546 195 541Z" fill="#e2c07a" />
      </Sheet>
      <Sheet name="garland" y={-30} wait={2.2}>
        {GARLAND.map(({ x, y }, i) => (
          <path key={x} d={`M${x} ${y}q${i % 2 ? 7 : -7} 1 ${i % 2 ? 9 : -9} 9q-7 1 ${i % 2 ? -9 : 9} -9Z`} fill="#8fa47e" strokeWidth={0.6} />
        ))}
        {GARLAND.map((flower) => (
          <Flower key={flower.x} {...flower} />
        ))}
      </Sheet>
      <Sheet name="couple" y={60} wait={2.5}>
        <g transform="translate(-39 -152) scale(1.2)">
          <Couple />
        </g>
      </Sheet>
      <Sheet name="bed" x={-110} y={30} wait={2}>
        <Bed />
      </Sheet>
      <Sheet name="bed" x={110} y={30} wait={2.1}>
        <g transform={flip}>
          <Bed />
        </g>
      </Sheet>
      {PETALS.map(([x, wait, time]) => (
        <i key={x} className="sc-at mal-petal" style={{ ...at(x, 440, 9, 9), "--in": `${3 + wait}s`, "--time": `${time}s` } as CSSProperties} />
      ))}
    </div>
  );
}
