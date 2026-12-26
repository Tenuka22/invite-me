import {
  BUILDING_NAME_MAX,
  type Building,
  type Hall,
  MAX_BUILDINGS,
  MAX_FLOORS,
  MAX_PATHS,
  type Path,
  type PlacedHall,
  STEP_FEET,
  addBuildingTo,
  addFloorOn,
  boundsOf,
  buildingsOf,
  floorsIn,
  overlaps,
  tableBox,
  thingBox,
} from "@invite-me/api/invites/hall";
import { Button, Dialog, DialogContent, Input, NumberField } from "@invite-me/ui/components";
import { WIDE, useMediaQuery } from "@invite-me/ui/lib/hooks/use-media-query";
import { cn } from "@invite-me/ui/lib/utils";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  Layers,
  LogIn,
  type LucideIcon,
  Maximize,
  MoreHorizontal,
  Plus,
  RotateCw,
  Route as PathIcon,
  Ruler,
  Trash2,
} from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { BuildingStack } from "@/components/building-stack";
import { feet, thingName } from "@/components/hall-drawing";

import { VenueCanvas, type VenueHandle } from "./canvas";
import { type Point, clashes, lengthOf, toPlanStep, turned } from "./layout";
import { STEP, venueOf } from "./model";
import type { Look, Picked } from "./view";

const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
const many = (n: number, one: string) => (n === 1 ? `1 ${one}` : `${n} ${one}s`);

type Props = {
  hall: PlacedHall;
  /** The hall as it is this moment, which may be newer than `hall`. */
  now: () => PlacedHall;
  onSave: (next: Hall, said: string, options?: { tag?: string; last?: string }) => void;
  onUndo: () => void;
  /** Goes to the drawing of a floor, where its walls are changed. */
  onPlan: (floorId: string) => void;
  floorId: string;
  onFloor: (floorId: string) => void;
};

/** The whole venue in 3D: buildings on the ground with paths between them, and any floor from inside. */
export default function VenueEditor({
  hall,
  now,
  onSave,
  onUndo,
  onPlan,
  floorId,
  onFloor,
}: Props) {
  const venue = useMemo(() => venueOf(hall, thingName), [hall]);
  const buildings = buildingsOf(hall);
  // It opens on the floor that was on the plan, the same hall, only standing up.
  const [insideId, setInsideId] = useState<string | null>(
    () => buildings.find((b) => floorsIn(hall, b.id).some((f) => f.id === floorId))?.id ?? null,
  );
  const [apart, setApart] = useState(false);
  const [selected, setSelected] = useState<Picked | null>(null);
  const wide = useMediaQuery(WIDE);
  const [more, setMore] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [drawn, setDrawn] = useState<number | null>(null);
  const handle = useRef<VenueHandle>(null);

  const inside = buildings.find((b) => b.id === insideId) ?? null;
  const floors = inside ? floorsIn(hall, inside.id) : [];
  const floor = floors.find((f) => f.id === floorId) ?? floors[0] ?? null;
  const all = apart && floors.length > 1;
  const look = useMemo<Look>(
    () => ({
      inside: insideId && floor ? { blockId: insideId, levelId: floor.id, apart: all } : null,
      selected,
      drawing,
      editable: true,
    }),
    [insideId, floor?.id, all, selected, drawing],
  );
  // What was chosen in it is what one wants to see next.
  useEffect(() => setMore(false), [insideId, floorId, all, selected?.id, drawing]);
  const wrong = useMemo(() => clashes(venue.blocks), [venue]);

  const enter = (buildingId: string, to?: string) => {
    setDrawing(false);
    setSelected(null);
    setApart(false);
    setInsideId(buildingId);
    onFloor(to ?? floorsIn(hall, buildingId)[0]!.id);
  };
  const leave = () => {
    setSelected(insideId ? { kind: "block", id: insideId } : null);
    setInsideId(null);
  };

  const editBuilding = (id: string, patch: Partial<Building>, said: string, tag?: string) => {
    const next = now();
    onSave(
      { ...next, buildings: buildingsOf(next).map((b) => (b.id === id ? { ...b, ...patch } : b)) },
      said,
      { tag },
    );
  };
  const editPaths = (change: (paths: Path[]) => Path[], said: string, tag?: string) => {
    const next = now();
    onSave({ ...next, paths: change(next.paths ?? []) }, said, { tag });
  };
  const addBuilding = () => {
    const { hall: larger, building: made } = addBuildingTo(now());
    onSave(larger, `Added ${made.name}.`);
    // Seen from outside, so that it can be put in its place.
    setInsideId(null);
    setSelected({ kind: "block", id: made.id });
  };
  const removeBuilding = (building: Building) => {
    const next = now();
    const gone = new Set(floorsIn(next, building.id).map((f) => f.id));
    const left = next.floors.filter((f) => !gone.has(f.id));
    const count = next.tables.filter((t) => gone.has(t.floor)).length;
    // Its tables keep their guests, and stand in another building from now on.
    onSave(
      {
        ...next,
        buildings: buildingsOf(next).filter((b) => b.id !== building.id),
        floors: left,
        tables: next.tables.map((t) =>
          gone.has(t.floor) ? { ...t, floor: left[0]!.id, x: undefined, y: undefined } : t,
        ),
      },
      `Removed ${building.name}.${count > 0 ? ` Its ${many(count, "table")} went to ${left[0]!.name}.` : ""}`,
    );
    setSelected(null);
  };
  const addFloor = (building: Building) => {
    const { hall: taller, floor: made } = addFloorOn(now(), building.id);
    onSave(taller, `Added ${made.name} to ${building.name}, with stairs up to it.`);
    if (inside) {
      setApart(false);
      setSelected(null);
      onFloor(made.id);
    }
  };
  /** With every floor in view, what is chosen says which floor one is on. */
  const choose = (picked: Picked | null) => {
    const on =
      picked?.kind === "item"
        ? venue.blocks.flatMap((b) => b.levels).find((l) => l.items.some((i) => i.id === picked.id))
        : undefined;
    if (on && on.id !== floor?.id) onFloor(on.id);
    setSelected(picked);
  };

  /** Moves what is chosen by whole steps: of the ground for a building, of the floor for what stands on it. */
  const move = (picked: Picked, step: Point) => {
    const next = now();
    if (picked.kind === "block") {
      const building = buildingsOf(next).find((b) => b.id === picked.id);
      if (building)
        editBuilding(
          building.id,
          { x: building.x + step.x, y: building.y + step.y },
          `Moved ${building.name}.`,
          `move:${building.id}`,
        );
      return;
    }
    if (picked.kind !== "item" || !floor) return;
    const room = next.floors.find((f) => f.id === floor.id)!;
    const all = boundsOf(room);
    const table = next.tables.find((t) => t.id === picked.id);
    const thing = room.things.find((t) => t.id === picked.id);
    const box = table ? tableBox(table) : thing ? thingBox(thing) : null;
    if (!box) return;
    const to = {
      ...box,
      x: Math.min(Math.max(0, box.x + step.x), all.w - box.w),
      y: Math.min(Math.max(0, box.y + step.y), all.h - box.h),
    };
    if (to.x === box.x && to.y === box.y) return;
    // What it lands on would have to make way, so a thing goes past other things and is put in the nearest free place.
    if (thing && room.things.some((t) => t !== thing && overlaps(to, thingBox(t)))) return;
    if (table)
      onSave(
        {
          ...next,
          tables: next.tables.map((t) => (t.id === table.id ? { ...t, x: to.x, y: to.y } : t)),
        },
        `Moved ${table.label}.`,
        { tag: `move:${table.id}`, last: table.id },
      );
    else if (thing)
      onSave(
        {
          ...next,
          floors: next.floors.map((f) =>
            f.id === room.id
              ? {
                  ...f,
                  things: f.things.map((t) => (t.id === thing.id ? { ...t, x: to.x, y: to.y } : t)),
                }
              : f,
          ),
        },
        `Moved: ${thingName(thing).toLowerCase()}.`,
        { tag: `move:${thing.id}` },
      );
  };
  const turn = (id: string) => {
    const block = venue.blocks.find((b) => b.id === id);
    if (block) editBuilding(id, turned(block), `Turned ${block.name}.`);
  };
  const removePath = (id: string) => {
    editPaths((paths) => paths.filter((p) => p.id !== id), "Removed the path.");
    setSelected(null);
  };

  function pressKey(event: KeyboardEvent) {
    if ((event.target as Element).closest("input, [role=dialog], [role=listbox]")) return;
    const taken = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    const arrow = ARROWS[event.key];
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      taken();
      if (!(drawing && handle.current?.undoPoint())) onUndo();
    } else if (event.ctrlKey || event.metaKey || event.altKey) return;
    else if (arrow && selected && selected.kind !== "path") {
      taken();
      move(selected, selected.kind === "block" || !inside ? arrow : toPlanStep(inside.turn, arrow));
    } else if (event.key === "Enter" && drawing) {
      taken();
      handle.current?.finishPath();
    } else if (event.key.toLowerCase() === "r" && selected?.kind === "block") {
      taken();
      turn(selected.id);
    } else if ((event.key === "Delete" || event.key === "Backspace") && selected?.kind === "path") {
      taken();
      removePath(selected.id);
    } else if (event.key === "Escape") {
      taken();
      if (drawing) setDrawing(false);
      else if (selected) setSelected(null);
      else if (inside) leave();
    }
  }

  const building =
    selected?.kind === "block" ? buildings.find((b) => b.id === selected.id) : undefined;
  const path =
    selected?.kind === "path" ? hall.paths?.find((p) => p.id === selected.id) : undefined;
  const item =
    selected?.kind === "item"
      ? venue.blocks
          .flatMap((b) => b.levels.flatMap((l) => l.items))
          .find((i) => i.id === selected.id)
      : undefined;
  const label =
    floor && inside
      ? `${floor.name} of ${inside.name} from above.`
      : `The venue: ${buildings.map((b) => b.name).join(", ")}, and ${many(hall.paths?.length ?? 0, "path")}.`;

  const panel =
    inside && floor && !item ? (
      <div className="grid gap-5">
        <BuildingStack
          hall={hall}
          building={inside}
          here={floor.id}
          all={all}
          onOpen={(id) => enter(inside.id, id)}
          onAdd={() => addFloor(inside)}
          onNewBuilding={addBuilding}
          onAll={() => setApart(!all)}
        />
        <p className="text-label text-text-muted">
          Press a table or anything else, then drag it to its place.
        </p>
        {all ? null : (
          <Button
            icon={<Ruler className="size-5" strokeWidth={1.75} aria-hidden />}
            onClick={() => onPlan(floor.id)}
          >
            Draw on the plan of {floor.name}
          </Button>
        )}
      </div>
    ) : inside && floor && item ? (
      <div className="grid gap-4">
        <Heading title={floor.name}>{inside.name}</Heading>
        <div className="grid gap-1 rounded-lg bg-young p-3 text-betel">
          <p className="font-semibold">{item.name}</p>
          <p className="text-label">
            Drag it, or use the arrow keys. Press Plan to change its size.
          </p>
        </div>
        <Button
          icon={<Ruler className="size-5" strokeWidth={1.75} aria-hidden />}
          onClick={() => onPlan(floor.id)}
        >
          Open the plan of this floor
        </Button>
        <p className="text-label text-text-muted">
          Walls, new tables and everything else you add are on the plan. A garden floor has no
          walls.
        </p>
      </div>
    ) : building ? (
      <div className="grid gap-4">
        <Back onClick={() => setSelected(null)} />
        <NameField
          key={building.id}
          value={building.name}
          onSave={(name) => editBuilding(building.id, { name }, `It is ${name} now.`)}
        />
        {wrong.has(building.id) ? (
          <p className="text-label font-semibold text-danger">
            It stands in another building. Move it apart.
          </p>
        ) : null}
        <Button
          icon={<LogIn className="size-5" strokeWidth={1.75} aria-hidden />}
          onClick={() => enter(building.id)}
        >
          Go inside
        </Button>
        <Button
          variant="secondary"
          icon={<RotateCw className="size-5" strokeWidth={1.75} aria-hidden />}
          onClick={() => turn(building.id)}
        >
          Turn it
        </Button>
        <Button
          variant="secondary"
          disabled={floorsIn(hall, building.id).length >= MAX_FLOORS}
          icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />}
          onClick={() => addFloor(building)}
        >
          Add a floor
        </Button>
        {buildings.length > 1 ? (
          <Button
            variant="secondary"
            icon={<Trash2 className="size-5" strokeWidth={1.75} aria-hidden />}
            onClick={() => removeBuilding(building)}
          >
            Remove this building
          </Button>
        ) : null}
        <p className="text-label text-text-muted">
          Drag it to move it, or use the arrow keys. One step is {STEP_FEET} feet.
        </p>
      </div>
    ) : path ? (
      <div className="grid gap-4">
        <Back onClick={() => setSelected(null)} />
        <Heading title="Path">{feet(Math.round(lengthOf(path.points)))} feet long</Heading>
        <div className="flex items-center justify-between gap-3">
          <span className="text-label font-semibold">
            Width <span className="block font-normal text-text-muted">feet</span>
          </span>
          <NumberField
            label="Width in feet"
            value={feet(path.width)}
            step={STEP_FEET}
            min={STEP_FEET}
            max={6 * STEP_FEET}
            onValueChange={(next) =>
              editPaths(
                (paths) =>
                  paths.map((p) =>
                    p.id === path.id
                      ? { ...p, width: Math.max(1, Math.round(next / STEP_FEET)) }
                      : p,
                  ),
                "Changed the path.",
                `path:${path.id}`,
              )
            }
          />
        </div>
        <Button
          variant="secondary"
          icon={<Trash2 className="size-5" strokeWidth={1.75} aria-hidden />}
          onClick={() => removePath(path.id)}
        >
          Remove the path
        </Button>
      </div>
    ) : (
      <div className="grid gap-5">
        <Heading title="The venue">
          Press a building to move it. Press it twice to go inside.
        </Heading>
        <section className="grid gap-2">
          <h3 className="text-label font-semibold">Buildings</h3>
          <ul>
            {buildings.map((b) => (
              <Pick
                key={b.id}
                icon={Building2}
                title={b.name}
                onClick={() => setSelected({ kind: "block", id: b.id })}
              >
                {wrong.has(b.id)
                  ? "Stands in another building"
                  : `${many(floorsIn(hall, b.id).length, "floor")}, ${many(hall.tables.filter((t) => floorsIn(hall, b.id).some((f) => f.id === t.floor)).length, "table")}`}
              </Pick>
            ))}
          </ul>
          <Button
            variant="secondary"
            disabled={buildings.length >= MAX_BUILDINGS}
            icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />}
            onClick={addBuilding}
          >
            Add a building
          </Button>
        </section>
        <section className="grid gap-2">
          <h3 className="text-label font-semibold">Paths</h3>
          <ul>
            {(hall.paths ?? []).map((p, i) => (
              <Pick
                key={p.id}
                icon={PathIcon}
                title={`Path ${i + 1}`}
                onClick={() => setSelected({ kind: "path", id: p.id })}
              >
                {feet(Math.round(lengthOf(p.points)))} feet long
              </Pick>
            ))}
          </ul>
          <Button
            variant="secondary"
            disabled={drawing || (hall.paths?.length ?? 0) >= MAX_PATHS}
            icon={<PathIcon className="size-5" strokeWidth={1.75} aria-hidden />}
            onClick={() => {
              setSelected(null);
              setDrawing(true);
            }}
          >
            Draw a path
          </Button>
        </section>
      </div>
    );
  /** On a phone the model has the screen. What one does most is under it; the rest opens over it. */
  const moreButton = (label: string, icon: ReactNode) => (
    <Button
      variant="secondary"
      size="lg"
      className="flex-1 px-3"
      icon={icon}
      onClick={() => setMore(true)}
    >
      {label}
    </Button>
  );
  const dots = <MoreHorizontal className="size-5" strokeWidth={1.75} aria-hidden />;
  const quick =
    inside && floor && item ? (
      <>
        <p className="min-w-0 flex-1 px-1">
          <span className="block truncate font-semibold">{item.name}</span>
          <span className="block truncate text-label text-text-muted">Drag it to its place</span>
        </p>
        <Button variant="secondary" size="lg" onClick={() => setSelected(null)}>
          Let go
        </Button>
      </>
    ) : inside && floor ? (
      <>
        {moreButton("This building", <Layers className="size-5" strokeWidth={1.75} aria-hidden />)}
        <Button
          size="lg"
          className="flex-1 px-3"
          icon={<Ruler className="size-5" strokeWidth={1.75} aria-hidden />}
          onClick={() => onPlan(floor.id)}
        >
          Draw on it
        </Button>
      </>
    ) : building ? (
      <>
        {moreButton(building.name, dots)}
        <Button
          size="lg"
          className="flex-1 px-3"
          icon={<LogIn className="size-5" strokeWidth={1.75} aria-hidden />}
          onClick={() => enter(building.id)}
        >
          Go inside
        </Button>
      </>
    ) : path ? (
      moreButton(`Path, ${feet(Math.round(lengthOf(path.points)))} feet long`, dots)
    ) : (
      moreButton(
        "Buildings and paths",
        <Building2 className="size-5" strokeWidth={1.75} aria-hidden />,
      )
    );

  return (
    <div
      className="pointer-events-auto relative flex min-h-0 flex-1 max-md:flex-col md:gap-3 md:p-4"
      onKeyDown={pressKey}
    >
      <div
        tabIndex={0}
        role="group"
        aria-label="The venue in 3D. Arrow keys move what is chosen, R turns a building, Escape goes back."
        className="relative min-h-0 min-w-0 flex-1 overflow-hidden border-border bg-sunken outline-offset-2 md:rounded-xl md:border"
      >
        <VenueCanvas
          ref={handle}
          venue={venue}
          look={look}
          unit={STEP}
          label={label}
          events={{
            onSelect: choose,
            onOpen: (id) => enter(id),
            onMove: move,
            onPath: (points) => {
              setDrawing(false);
              const id = crypto.randomUUID();
              editPaths(
                (paths) => [...paths, { id, width: 1, points: [...points] }],
                "Added a path.",
              );
              setSelected({ kind: "path", id });
            },
            onDrawing: setDrawn,
          }}
        />
        {inside ? (
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center gap-2 *:pointer-events-auto max-sm:inset-x-2 max-sm:top-2">
            <Button
              variant="secondary"
              aria-label="Whole venue"
              className="shrink-0 max-sm:px-3"
              icon={<ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />}
              onClick={leave}
            >
              <span className="max-sm:hidden">Whole venue</span>
            </Button>
            <nav
              aria-label="Floors"
              className="flex min-w-0 items-center gap-1 overflow-x-auto rounded-full border border-border bg-surface p-1 [scrollbar-width:none]"
            >
              {floors.length > 1 ? (
                <FloorTab here={all} onClick={() => setApart(true)}>
                  All floors
                </FloorTab>
              ) : null}
              {floors.map((f) => (
                <FloorTab
                  key={f.id}
                  here={!all && f.id === floor?.id}
                  onClick={() => enter(inside.id, f.id)}
                >
                  {f.name}
                </FloorTab>
              ))}
              {floors.length < MAX_FLOORS ? (
                <FloorTab onClick={() => addFloor(inside)}>
                  <Plus className="size-4" strokeWidth={2} aria-hidden />
                  Add floor
                </FloorTab>
              ) : null}
            </nav>
          </div>
        ) : null}
        <Button
          variant="secondary"
          size="icon"
          aria-label="Show everything"
          className="absolute bottom-3 right-3"
          onClick={() => handle.current?.fit()}
        >
          <Maximize className="size-5" strokeWidth={1.75} aria-hidden />
        </Button>
        {drawing ? (
          <div
            role="status"
            className="absolute inset-x-3 bottom-16 mx-auto flex w-fit max-w-full flex-wrap items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-rest"
          >
            <p className="text-label font-semibold">
              {drawn
                ? `${Math.round(drawn / 0.3048)} feet. Press at each bend, and the last point twice to end.`
                : "Press the ground where the path begins."}
            </p>
            <Button disabled={!drawn} onClick={() => handle.current?.finishPath()}>
              End the path
            </Button>
            <Button variant="ghost" onClick={() => setDrawing(false)}>
              Cancel
            </Button>
          </div>
        ) : null}
      </div>

      {wide ? (
        <aside
          aria-label="The venue"
          className="max-h-full w-80 shrink-0 self-start overflow-y-auto rounded-xl border border-border bg-surface p-4 shadow-rest [scrollbar-width:thin]"
        >
          {panel}
        </aside>
      ) : (
        <>
          <div className="flex shrink-0 items-center gap-2 border-t border-border bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {quick}
          </div>
          <Dialog open={more} onOpenChange={setMore}>
            {more ? (
              <DialogContent title={inside ? "This building" : "The venue"}>
                <div className="pb-4">{panel}</div>
              </DialogContent>
            ) : null}
          </Dialog>
        </>
      )}
    </div>
  );
}

const Heading = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="grid gap-1">
    <h2 className="font-ceremony text-title">{title}</h2>
    <p className="text-label text-text-muted">{children}</p>
  </div>
);

const FloorTab = ({
  here = false,
  onClick,
  children,
}: {
  here?: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-current={here ? "true" : undefined}
    onClick={onClick}
    className={cn(
      "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-label font-semibold",
      here ? "bg-young text-betel" : "text-text-muted hover:bg-sunken hover:text-text",
    )}
  >
    {children}
  </button>
);

const Back = ({ onClick }: { onClick: () => void }) => (
  <Button
    variant="link"
    className="min-h-11 justify-self-start"
    icon={<ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />}
    onClick={onClick}
  >
    Back to the venue
  </Button>
);

const Pick = ({
  icon: Icon,
  title,
  children,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  onClick: () => void;
}) => (
  <li>
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-young/60"
    >
      <Icon className="size-5 shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{title}</span>
        <span className="block truncate text-label text-text-muted">{children}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden />
    </button>
  </li>
);

/** Saved when you leave it. A building always has a name. */
function NameField({ value, onSave }: { value: string; onSave: (name: string) => void }) {
  const [name, setName] = useState(value);
  return (
    <label className="grid gap-1.5 text-label font-semibold">
      Name of this building
      <Input
        className="font-normal"
        value={name}
        placeholder="e.g. Garden hall"
        maxLength={BUILDING_NAME_MAX}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => {
          const next = name.trim();
          if (next && next !== value) onSave(next);
          else setName(value);
        }}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      />
    </label>
  );
}
