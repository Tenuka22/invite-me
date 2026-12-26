import { type MouseEvent, type ReactNode, useEffect, useState } from "react";

import { type PartProps, type Place, place } from "../birthday/card";
import { mayPlay } from "../birthday/kit";
import half from "./art/half.webp";
import kiss1 from "./art/kiss-1.webp";
import kiss2 from "./art/kiss-2.webp";
import kiss3 from "./art/kiss-3.webp";
import kiss4 from "./art/kiss-4.webp";
import leaf from "./art/leaf.webp";
import one from "./art/one.webp";
import pair from "./art/pair.webp";
import tilted from "./art/tilted.webp";
import "./jambu.css";

/** `hang` swings from its stalk; the others lie on the paper. */
const FRUIT: (Place & { src: string; hang?: boolean })[] = [
  { src: one, w: 60, left: 44, top: -16, turn: 4, delay: 0.5, hang: true },
  { src: leaf, w: 92, right: 34, top: -10, turn: -6, delay: 0.75, hang: true },
  { src: tilted, w: 88, left: -34, top: "55%", turn: -18, delay: 1 },
  { src: pair, w: 92, right: -34, top: "50%", turn: 14, delay: 1.2 },
  { src: half, w: 70, right: 46, bottom: "3%", turn: 16, delay: 1.45 },
  { src: one, w: 42, left: 26, bottom: "17%", turn: -24, delay: 1.6 },
];
const KISSES = [kiss1, kiss2, kiss3, kiss4];
const STAMPED: (Place & { kiss: number })[] = [
  { kiss: 3, w: 64, right: 10, top: "17%", turn: 12, delay: 2.5 },
  { kiss: 0, w: 82, left: 52, bottom: "3%", turn: -14, delay: 2.9 },
];
/** Kisses thrown round the card after a yes: from the left and the top, in percent. */
const THROWN = [
  [12, 24],
  [86, 38],
  [16, 66],
  [80, 74],
  [48, 6],
] as const;
/** The oldest goes when there are more. */
const MOST = 9;

type Kiss = { id: number; x: number; y: number };

export function JambuAround({ live = false, celebrate = false }: PartProps): ReactNode {
  const [kisses, setKisses] = useState<Kiss[]>([]);
  const add = (more: readonly (readonly [number, number])[]) => setKisses((now) => [...now, ...more.map(([x, y], i) => ({ id: (now.at(-1)?.id ?? 0) + i + 1, x, y }))].slice(-MOST));
  useEffect(() => {
    if (celebrate) add(THROWN);
  }, [celebrate]);

  function touch(event: MouseEvent<HTMLDivElement>) {
    if (!live) return;
    const fruit = (event.target as Element).closest(".jb-fruit");
    if (fruit) {
      if (mayPlay(live)) fruit.animate([{ rotate: "var(--turn)" }, { rotate: "calc(var(--turn) + 24deg)", translate: "0 -14%" }, { rotate: "calc(var(--turn) - 17deg)" }, { rotate: "calc(var(--turn) + 8deg)" }, { rotate: "var(--turn)" }], { duration: 1300, easing: "ease-in-out" });
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    add([[((event.clientX - box.left) / box.width) * 100, ((event.clientY - box.top) / box.height) * 100]]);
  }

  return (
    <div className="jb-paper" data-tap={live || undefined} onClick={touch}>
      {STAMPED.map(({ kiss, ...at }) => (
        <div key={kiss} className="by-item jb-kiss" style={place(at)}>
          <img src={KISSES[kiss]} alt="" draggable={false} />
        </div>
      ))}
      {kisses.map(({ id, x, y }, i) => (
        <div key={id} className="by-item jb-kiss is-new" style={{ ...place({ w: 70, left: 0, turn: ((id * 47) % 70) - 35 }), left: `${x}%`, top: `${y}%`, "--in": celebrate ? `${i * 0.12}s` : "0s" } as ReturnType<typeof place>}>
          <img src={KISSES[id % KISSES.length]} alt="" draggable={false} />
        </div>
      ))}
      {FRUIT.map(({ src, hang, ...at }) => (
        <div key={at.delay} className={`by-item jb-fruit ${hang ? "is-hung" : ""}`} style={place(at)}>
          <img src={src} alt="" draggable={false} />
        </div>
      ))}
    </div>
  );
}
