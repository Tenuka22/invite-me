import {
  type Building,
  type Floor,
  type Part,
  MAX_BUILDINGS,
  MAX_FLOORS,
  type PlacedHall,
  type Spot,
  buildingsOf,
  cornerOf,
  floorsIn,
  wallsOf,
} from "@invite-me/api/invites/hall";
import { Button } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { Building2, Layers, Plus } from "lucide-react";

/** From one floor to the next in the picture. A name beside each one is as tall as a finger. */
const STOREY = 46;
const WIDE = 132;
const THICK = 6;

/** Seen from a corner above, as one draws a box on paper. */
const seen = ({ x, y }: Spot): Spot => ({ x: x - y, y: (x + y) / 2 });

/** A building as it stands: its floors one on top of the other, in their real shape, each with its name beside it. */
export function BuildingStack({
  hall,
  building,
  here,
  onOpen,
  onAdd,
  onNewBuilding,
  onAll,
  all = false,
}: {
  hall: PlacedHall;
  building: Building;
  /** The floor that is open. */ here: string;
  onOpen: (floorId: string) => void;
  onAdd: () => void;
  onNewBuilding: () => void;
  /** Shows every floor at once, where that is possible. */ onAll?: () => void;
  all?: boolean;
}) {
  const floors = floorsIn(hall, building.id);
  const shapes = floors.map((floor) => {
    const corner = cornerOf(floor);
    return wallsOf(floor).map((run) =>
      run.map((p) => seen({ x: p.x + corner.x, y: p.y + corner.y })),
    );
  });
  const points = shapes.flat(2);
  const [left, right] = [Math.min(...points.map((p) => p.x)), Math.max(...points.map((p) => p.x))];
  const [top, bottom] = [Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.y))];
  const scale = Math.min(WIDE / (right - left), 84 / (bottom - top));
  const tall = (bottom - top) * scale;
  /** How far down its own middle is, so that a name stands beside its floor. */
  const middle = (floor: number) => {
    const ys = shapes[floor]!.flat().map((p) => p.y);
    return ((Math.min(...ys) + Math.max(...ys)) / 2 - top) * scale;
  };
  const height = tall + THICK + (floors.length - 1) * STOREY + 4;
  const path = (floor: number, down: number) =>
    shapes[floor]!.map(
      (run) =>
        `M${run.map((p) => `${((p.x - left) * scale + (WIDE - (right - left) * scale) / 2).toFixed(1)} ${((p.y - top) * scale + (floors.length - 1 - floor) * STOREY + 2 + down).toFixed(1)}`).join("L")}Z`,
    ).join("");
  return (
    <section aria-label={`Floors of ${building.name}`} className="grid gap-3">
      <h2 className="font-ceremony text-title">{building.name}</h2>
      <Button
        variant="secondary"
        disabled={floors.length >= MAX_FLOORS}
        icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />}
        onClick={onAdd}
      >
        Add a floor on top
      </Button>
      <div className="flex gap-2">
        <svg
          width={WIDE}
          height={height}
          viewBox={`0 0 ${WIDE} ${height}`}
          aria-hidden
          className="shrink-0"
        >
          {floors.map((floor, i) => {
            const open = all || floor.id === here;
            return (
              <g
                key={floor.id}
                className="cursor-pointer"
                onClick={() => onOpen(floor.id)}
                strokeWidth={1.5}
                strokeLinejoin="round"
                stroke="var(--betel)"
              >
                <path
                  d={path(i, THICK)}
                  fill="var(--betel)"
                  fillOpacity={0.35}
                  fillRule="evenodd"
                />
                <path
                  d={path(i, 0)}
                  fill={open ? "var(--young)" : "var(--color-paper)"}
                  fillRule="evenodd"
                />
              </g>
            );
          })}
        </svg>
        <ul className="relative min-w-0 flex-1" style={{ height }}>
          {floors.map((floor, i) => (
            <li
              key={floor.id}
              className="absolute inset-x-0"
              style={{ top: (floors.length - 1 - i) * STOREY + 2 + middle(i) - 22 }}
            >
              <button
                type="button"
                aria-current={!all && floor.id === here ? "true" : undefined}
                onClick={() => onOpen(floor.id)}
                className={cn(
                  "flex min-h-11 w-full items-center rounded-lg px-3 text-left text-label font-semibold",
                  !all && floor.id === here
                    ? "bg-young text-betel"
                    : "text-text-muted hover:bg-sunken hover:text-text",
                )}
              >
                <span className="truncate">{floor.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Button
        variant="secondary"
        disabled={buildingsOf(hall).length >= MAX_BUILDINGS}
        icon={<Building2 className="size-5" strokeWidth={1.75} aria-hidden />}
        onClick={onNewBuilding}
      >
        New building
      </Button>
      {onAll && floors.length > 1 ? (
        <Button
          variant="secondary"
          icon={<Layers className="size-5" strokeWidth={1.75} aria-hidden />}
          onClick={onAll}
        >
          {all ? "Put the floors together" : "See all floors at once"}
        </Button>
      ) : null}
    </section>
  );
}

/** The floor under this one, or above it when this is the lowest: what one wants to line the walls up with. */
export function neighbourOf(
  hall: PlacedHall,
  building: Building,
  floor: Floor,
): { floor: Floor; where: "below" | "above" } | null {
  const floors = floorsIn(hall, building.id);
  const at = floors.findIndex((f) => f.id === floor.id);
  if (at > 0) return { floor: floors[at - 1]!, where: "below" };
  return floors.length > 1 ? { floor: floors[1]!, where: "above" } : null;
}

/** The walls of another floor, in the steps of this one's plan. */
export const partsOn = (floor: Floor, on: Floor): Part[] => {
  const [its, own] = [cornerOf(floor), cornerOf(on)];
  return floor.parts.map((part) => ({
    ...part,
    x: part.x + its.x - own.x,
    y: part.y + its.y - own.y,
  }));
};
const wallsText = (parts: readonly Part[]) =>
  wallsOf({ parts })
    .map((run) =>
      run
        .map((p) => `${p.x},${p.y}`)
        .sort()
        .join(" "),
    )
    .sort()
    .join("|");
/** Whether two floors have the same walls, one right above the other. */
export const sameWalls = (a: Floor, b: Floor) => wallsText(partsOn(a, b)) === wallsText(b.parts);

/** The walls of another floor, as they fall on this one's plan. */
export function FloorOutline({ floor, on, k }: { floor: Floor; on: Floor; k: number }) {
  const d = wallsOf({ parts: partsOn(floor, on) })
    .map((run) => `M${run.map((p) => `${p.x} ${p.y}`).join("L")}Z`)
    .join("");
  return (
    <path
      d={d}
      fill="none"
      stroke="var(--color-text)"
      strokeOpacity={0.55}
      strokeWidth={2 / k}
      strokeDasharray={`${3 / k} ${6 / k}`}
      strokeLinecap="round"
      pointerEvents="none"
    />
  );
}
