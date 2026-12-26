import {
  type Building,
  type Floor,
  type PlacedHall,
  STEP_FEET,
  type Thing,
  type ThingKind,
  boundsOf,
  buildingsOf,
  cornerOf,
  doorSide,
  floorsIn,
  tableBox,
} from "@invite-me/api/invites/hall";

import type { Block, Campus, Door, Item, Point, Space } from "./layout";

/** One step of the grid, in metres. */
export const STEP = STEP_FEET * 0.3048;

const SURFACE = { wood: "wood", carpet: "carpet", tiles: undefined, grass: "leaf" } as const;
/** What each thing looks like in 3D. Entrances are doorways in the wall. */
const MODEL: Record<Exclude<ThingKind, "entrance">, string> = {
  stage: "stage",
  poruwa: "poruwa",
  dance: "dance",
  music: "music",
  buffet: "buffet",
  bar: "counter",
  cake: "cake",
  gifts: "gifts",
  photo: "backdrop",
  stairs: "stairs",
  lift: "lift",
  toilets: "booth",
  kitchen: "booth",
  pillar: "pillar",
};

const doorway = (floor: Floor, door: Thing): Door => {
  const side = doorSide(floor, door);
  if (side === "top") return { x: door.x, y: door.y, along: "x", length: door.w };
  if (side === "bottom") return { x: door.x, y: door.y + door.h, along: "x", length: door.w };
  if (side === "left") return { x: door.x, y: door.y, along: "y", length: door.h };
  return { x: door.x + door.w, y: door.y, along: "y", length: door.h };
};

/** The venue to look at in 3D: every building where it stands, with what is on each floor. */
export const venueOf = (hall: PlacedHall, nameOf: (thing: Thing) => string): Campus => ({
  paths: hall.paths ?? [],
  blocks: buildingsOf(hall).map((building): Block => ({
    id: building.id,
    name: building.name,
    site: { x: building.x, y: building.y, turn: building.turn },
    levels: floorsIn(hall, building.id).map((floor, level) => {
      const tables = hall.tables.filter((t) => t.floor === floor.id);
      // The building's floors are drawn from its one corner.
      const at = cornerOf(floor);
      const inBuilding = <T extends Point>(spot: T): T => ({
        ...spot,
        x: spot.x + at.x,
        y: spot.y + at.y,
      });
      const space: Space = {
        id: floor.id,
        name: floor.name,
        rects: floor.parts.map((p) => inBuilding({ x: p.x, y: p.y, w: p.w, d: p.h })),
        surface: SURFACE[floor.surface],
        fixed: true,
      };
      return {
        id: floor.id,
        label: floor.name,
        level,
        open: floor.surface === "grass",
        spaces: [space],
        doors: floor.things
          .filter((t) => t.kind === "entrance")
          .map((t) => inBuilding(doorway(floor, t))),
        items: [
          ...floor.things.flatMap((t): Item[] =>
            t.kind === "entrance"
              ? []
              : [
                  {
                    id: t.id,
                    name: nameOf(t),
                    // The small ones say what they are by their shape.
                    mark: t.w * t.h > 4 ? nameOf(t) : undefined,
                    kind: MODEL[t.kind],
                    x: t.x + t.w / 2,
                    y: t.y + t.h / 2,
                    w: t.w,
                    d: t.h,
                    turn: 0,
                  },
                ],
          ),
          ...tables.map((t): Item => {
            const box = tableBox(t);
            return {
              id: t.id,
              name: t.label,
              mark: t.label.replace(/^table\s+(?=\S)/iu, ""),
              kind: t.shape,
              x: box.x + box.w / 2,
              y: box.y + box.h / 2,
              w: box.w,
              d: box.h,
              seats: t.seats,
              turn: t.shape === "long" && t.turned ? 1 : 0,
            };
          }),
        ].map(inBuilding),
      };
    }),
  })),
});

/** Beside everything else, with a gap to walk through. */
export const besideAll = (hall: PlacedHall): Pick<Building, "x" | "y" | "turn"> => {
  const right = buildingsOf(hall).flatMap((b) =>
    floorsIn(hall, b.id).map((f) => {
      const all = boundsOf(f);
      const at = cornerOf(f);
      // Its right end on the ground, whichever way the building is turned.
      return b.x + [at.x + all.w, -at.y, -at.x, at.y + all.h][b.turn]!;
    }),
  );
  return { x: Math.max(...right) + 6, y: 0, turn: 0 };
};
