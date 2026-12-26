import { type PlacedHall, boundsOf, floorTitle } from "@invite-me/api/invites/hall";
import { SegmentedControl, buttonStyles } from "@invite-me/ui/components";
import { Link } from "@tanstack/react-router";
import { PencilRuler } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { FillKey, FloorDrawing, MARGIN, MEASURED } from "@/components/hall-drawing";
import { type Seated, fillOf } from "@/lib/hall-seats";

/** From this many pixels to a step, how many sit at a table can be read off the drawing. */
export const COUNT_FROM = 26;
/** A step is never smaller than this, or a finger couldn't press one table and not the next. */
const SMALLEST_STEP = 17;

const takenAt = (seated: readonly Seated[]) => new Map(seated.map(({ table, taken }) => [table.id, taken]));

/** The hall to look at, one floor at a time. Pressing a table opens it; moving things is for the editor. */
export function HallView({ eventId, hall, seated, onOpen }: { eventId: string; hall: PlacedHall; seated: readonly Seated[]; onOpen: (tableId: string) => void }) {
  const [floorId, setFloorId] = useState(hall.floors[0]!.id);
  const floor = hall.floors.find((f) => f.id === floorId) ?? hall.floors[0]!;
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const sizes = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    sizes.observe(frame.current!);
    return () => sizes.disconnect();
  }, []);
  const taken = useMemo(() => takenAt(seated), [seated]);
  const here = seated.filter((s) => s.table.floor === floor.id);
  const all = boundsOf(floor);
  // A narrow screen keeps its width for the tables.
  const measured = width > 560;
  const margin = measured ? MEASURED : MARGIN;
  const across = all.w + margin + MARGIN;
  const down = all.h + margin + MARGIN;
  const step = Math.min(56, Math.max(SMALLEST_STEP, width / across));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {hall.floors.length > 1 ? (
          <SegmentedControl
            aria-label="Floor"
            value={floor.id}
            onValueChange={setFloorId}
            options={hall.floors.map((f) => ({ value: f.id, label: floorTitle(hall, f) }))}
            className="w-auto max-w-full overflow-x-auto"
          />
        ) : (
          <h3 className="font-ceremony text-title">{floor.name}</h3>
        )}
        <Link to="/invitations/$id/hall" params={{ id: eventId }} className={buttonStyles({ variant: "secondary", className: "max-sm:w-full" })}>
          <PencilRuler className="size-5" strokeWidth={1.75} aria-hidden />
          Change the hall
        </Link>
      </div>
      <div ref={frame} className="overflow-x-auto">
        {width > 0 ? (
          <svg role="group" aria-label={floor.name} viewBox={`${all.x - margin} ${all.y - margin} ${across} ${down}`} width={across * step} height={down * step} className="mx-auto block max-w-none select-none">
            <FloorDrawing floor={floor} tables={here.map((s) => s.table)} taken={taken} count={step >= COUNT_FROM} measured={measured} onPress={onOpen} />
          </svg>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <FillKey used={new Set(here.map(fillOf))} />
        <p className="text-label text-text-muted">{here.length === 0 ? "No tables on this floor yet." : "Press a table to see who sits there."}</p>
      </div>
    </div>
  );
}

/** Every floor on paper, one under the other. */
export function HallOnPaper({ hall, seated }: { hall: PlacedHall; seated: readonly Seated[] }) {
  const taken = takenAt(seated);
  return (
    <div className="hidden gap-6 print:grid">
      {hall.floors.map((floor) => {
        const all = boundsOf(floor);
        return (
        <section key={floor.id} aria-label={floor.name} className="grid break-inside-avoid gap-2">
          {hall.floors.length > 1 ? <h2 className="font-ceremony text-title">{floorTitle(hall, floor)}</h2> : null}
          <svg viewBox={`${all.x - MEASURED} ${all.y - MEASURED} ${all.w + MEASURED + MARGIN} ${all.h + MEASURED + MARGIN}`} className="mx-auto block max-h-[215mm] w-full">
            <FloorDrawing floor={floor} tables={hall.tables.filter((t) => t.floor === floor.id)} taken={taken} count measured paper />
          </svg>
        </section>
        );
      })}
    </div>
  );
}
