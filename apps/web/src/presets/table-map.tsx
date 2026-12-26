import { type TablePlace, boundsOf, tableBox, wayTo } from "@invite-me/api/invites/hall";
import { useMemo } from "react";

import { FloorDrawing, MARGIN } from "@/components/hall-drawing";

const NOBODY: ReadonlyMap<string, number> = new Map();

/** The hall drawn in the design's own colours, with the guest's table filled in and the way to it from the door. */
export default function TableMap({ place, label }: { place: TablePlace; label: string }) {
  const { floor, tables, id } = place;
  const { x, y, w, h } = boundsOf(floor);
  const way = useMemo(() => wayTo(place), [place]);
  const mine = tableBox(tables.find((table) => table.id === id)!);
  // The walk ends beside the table; the line goes on to its edge.
  const last = way?.at(-1);
  const inside = (at: number, from: number, size: number) => Math.min(from + size - 0.45, Math.max(from + 0.45, at));
  const line = way && last ? [...way, { x: inside(last.x, mine.x, mine.w), y: inside(last.y, mine.y, mine.h) }] : null;
  return (
    <svg role="img" aria-label={label} viewBox={`${x - MARGIN} ${y - MARGIN} ${w + 2 * MARGIN} ${h + 2 * MARGIN}`} className="stage-hall">
      <FloorDrawing floor={floor} tables={tables} taken={NOBODY} count={false} mine={id} />
      {line ? <path className="stage-way" d={`M${line.map((p) => `${p.x} ${p.y}`).join("L")}`} pathLength={1} /> : null}
      <circle className="stage-here" cx={mine.x + mine.w / 2} cy={mine.y + mine.h / 2} r={mine.w / 2 + 0.1} />
    </svg>
  );
}
