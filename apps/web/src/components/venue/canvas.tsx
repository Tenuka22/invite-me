import { type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";

import type { Tone } from "./furniture";
import type { Campus } from "./layout";
import { type CampusEvents, CampusView, type Look, type Palette } from "./view";

const TONES: ReadonlyArray<Tone | "ground" | "grid" | "sky" | "light" | "selected" | "clash"> = [
  "wall",
  "slab",
  "floor",
  "glass",
  "door",
  "wood",
  "metal",
  "cloth",
  "dark",
  "busy",
  "path",
  "leaf",
  "carpet",
  "ground",
  "grid",
  "sky",
  "light",
  "selected",
  "clash",
];
/** The model's colours are the `--model-*` tokens in index.css. */
const paletteOf = (element: HTMLElement): Palette => {
  const style = getComputedStyle(element);
  return Object.fromEntries(
    TONES.map((tone) => [tone, style.getPropertyValue(`--model-${tone}`).trim()]),
  ) as Palette;
};

export type VenueHandle = { fit: () => void; finishPath: () => void; undoPoint: () => boolean };

export function VenueCanvas({
  venue,
  look,
  unit,
  events,
  label,
  ref,
}: {
  venue: Campus;
  look: Look;
  unit: number;
  events: CampusEvents;
  label: string;
  ref: Ref<VenueHandle>;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<CampusView | null>(null);
  const [failed, setFailed] = useState(false);
  // The view lives longer than one render; it always calls the newest handlers.
  const latest = useRef(events);
  latest.current = events;

  useEffect(() => {
    try {
      view.current = new CampusView(
        host.current!,
        unit,
        paletteOf(host.current!),
        {
          onSelect: (picked) => latest.current.onSelect(picked),
          onOpen: (id) => latest.current.onOpen(id),
          onMove: (picked, step) => latest.current.onMove(picked, step),
          onPath: (points) => latest.current.onPath(points),
          onDrawing: (metres) => latest.current.onDrawing(metres),
        },
        1,
      );
    } catch {
      // No WebGL here. The panel still does everything, and the plan needs none.
      setFailed(true);
    }
    return () => {
      view.current?.dispose();
      view.current = null;
    };
  }, [unit]);
  useEffect(() => view.current?.show(venue, look), [venue, look, unit]);
  useImperativeHandle(
    ref,
    () => ({
      fit: () => view.current?.fit(),
      finishPath: () => view.current?.finishPath(),
      undoPoint: () => view.current?.undoPoint() ?? false,
    }),
    [],
  );

  return (
    <div ref={host} role="img" aria-label={label} className="absolute inset-0 overflow-hidden">
      {failed ? (
        <p className="absolute inset-0 grid place-items-center p-8 text-center">
          This browser can't draw in 3D. You can still arrange everything with the panel, or use the
          plan.
        </p>
      ) : null}
    </div>
  );
}
