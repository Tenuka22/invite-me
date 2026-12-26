/** Simple solid models, made of boxes and tubes in metres around the middle of the thing, standing at height 0. */

export type Tone =
  | "wall"
  | "slab"
  | "floor"
  | "glass"
  | "door"
  | "wood"
  | "metal"
  | "cloth"
  | "dark"
  | "busy"
  | "path"
  | "leaf"
  | "carpet";

export interface Piece {
  readonly shape: "box" | "tube";
  /** The middle of its base. */
  readonly at: readonly [x: number, y: number, z: number];
  readonly size: readonly [w: number, h: number, d: number];
  readonly tone: Tone;
}

const box = (
  tone: Tone,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
): Piece => ({ shape: "box", tone, at: [x, y, z], size: [w, h, d] });
const tube = (tone: Tone, x: number, y: number, z: number, across: number, h: number): Piece => ({
  shape: "tube",
  tone,
  at: [x, y, z],
  size: [across, h, across],
});

const chair = (x: number, z: number, back: 1 | -1 = 1): ReadonlyArray<Piece> => [
  box("dark", x, 0, z, 0.36, 0.44, 0.36),
  box("cloth", x, 0.44, z, 0.42, 0.05, 0.42),
  box("cloth", x, 0.5, z + back * 0.19, 0.42, 0.4, 0.05),
];
const table = (w: number, d: number, tone: Tone = "wood", h = 0.74): ReadonlyArray<Piece> => [
  box(tone, 0, h - 0.05, 0, w, 0.05, d),
  ...(
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const
  ).map(([x, z]) => box("dark", x * (w / 2 - 0.06), 0, z * (d / 2 - 0.06), 0.05, h - 0.05, 0.05)),
];
const screen = (y: number, w: number, h: number, z = 0): ReadonlyArray<Piece> => [
  box("dark", 0, y, z, w, h, 0.05),
];

type Model = (w: number, d: number, seats?: number) => ReadonlyArray<Piece>;

const MODELS: Record<string, Model> = {
  desk: () => [...table(1.1, 0.5), ...chair(-0.27, 0.5), ...chair(0.27, 0.5)],
  table: (w, d) => table(w, d),
  chair: () => chair(0, 0),
  board: (w) => [
    box("dark", -w / 2 + 0.1, 0, 0, 0.05, 1.9, 0.4),
    box("dark", w / 2 - 0.1, 0, 0, 0.05, 1.9, 0.4),
    box("wall", 0, 0.8, 0, w, 1.1, 0.05),
  ],
  projector: () => [
    ...table(0.6, 0.5, "metal", 0.9),
    box("wall", 0, 0.9, 0, 0.34, 0.12, 0.26),
    tube("dark", 0, 0.93, 0.13, 0.07, 0.07),
  ],
  computer: () => [
    ...table(1, 0.6),
    ...screen(0.86, 0.56, 0.34, -0.1),
    box("dark", 0, 0.74, -0.1, 0.16, 0.12, 0.12),
    box("wall", 0, 0.74, 0.14, 0.42, 0.03, 0.14),
  ],
  printer: () => [
    ...table(0.7, 0.6, "metal", 0.6),
    box("wall", 0, 0.6, 0, 0.5, 0.3, 0.42),
    box("dark", 0, 0.9, 0, 0.4, 0.03, 0.3),
  ],
  speaker: () => [box("dark", 0, 0, 0, 0.42, 1.05, 0.38), tube("metal", 0, 1.05, 0, 0.2, 0.02)],
  fan: () => [
    tube("dark", 0, 0, 0, 0.4, 0.05),
    tube("metal", 0, 0.05, 0, 0.05, 1.2),
    box("metal", 0, 1.1, 0, 0.44, 0.44, 0.12),
  ],
  cupboard: () => [box("wood", 0, 0, 0, 1, 1.8, 0.45), box("dark", 0, 0.1, 0.23, 0.02, 1.6, 0.01)],
  shelf: () => [
    box("wood", 0, 0, 0, 1.1, 1.8, 0.3),
    ...[0.4, 0.85, 1.3].map((y) => box("cloth", 0, y, 0.05, 1, 0.26, 0.26)),
  ],
  piano: () => [
    box("dark", 0, 0, -0.1, 1.5, 1.2, 0.5),
    box("wall", 0, 0.7, 0.24, 1.3, 0.05, 0.18),
    ...chair(0, 0.8),
  ],
  sofa: () => [
    box("cloth", 0, 0, 0, 1.8, 0.42, 0.8),
    box("cloth", 0, 0.42, -0.32, 1.8, 0.4, 0.18),
    box("cloth", -0.85, 0.42, 0, 0.16, 0.2, 0.8),
    box("cloth", 0.85, 0.42, 0, 0.16, 0.2, 0.8),
  ],
  plant: () => [
    tube("wall", 0, 0, 0, 0.34, 0.36),
    tube("leaf", 0, 0.36, 0, 0.6, 0.55),
    tube("leaf", 0, 0.8, 0, 0.36, 0.35),
  ],
  stage: (w, d) => [
    box("slab", 0, 0, 0, w, 0.5, d),
    box("cloth", 0, 0.5, -d / 2 + 0.1, w, 2.1, 0.12),
    box("dark", w / 2 - 0.35, 0, d / 2 + 0.15, 0.6, 0.25, 0.3),
  ],
  counter: (w, d) => [
    box("wood", 0, 0, 0, w, 0.95, Math.min(d, 0.9)),
    box("wall", 0, 0.95, 0, w + 0.06, 0.05, Math.min(d, 0.9) + 0.06),
  ],
  rug: (w, d) => [box("cloth", 0, 0, 0, w, 0.03, d)],
  pillar: (w) => [tube("wall", 0, 0, 0, Math.min(w, 0.7), 1.1)],
  stairs: (w, d) =>
    Array.from({ length: 6 }, (_, i) =>
      box("slab", 0, 0, d / 2 - (d / 6) * (i + 0.5), w, 0.18 * (i + 1), d / 6),
    ),
  /** The opening they come up through, with a rail round three sides. */
  stairwell: (w, d) => [
    box("dark", 0, 0, 0, w - 0.1, 0.02, d - 0.1),
    ...Array.from({ length: 4 }, (_, i) =>
      box("slab", 0, 0.02, d / 2 - 0.25 - i * 0.55, w - 0.3, 0.06 - i * 0.015, 0.32),
    ),
    box("metal", 0, 0.9, -d / 2 + 0.05, w, 0.06, 0.06),
    ...[-1, 1].map((side) => box("metal", side * (w / 2 - 0.05), 0.9, 0, 0.06, 0.06, d)),
    ...[-1, 1].flatMap((side) =>
      [-1, 1].map((end) =>
        box("metal", side * (w / 2 - 0.05), 0, end * (d / 2 - 0.05), 0.06, 0.9, 0.06),
      ),
    ),
  ],
  box: () => [box("wood", 0, 0, 0, 0.6, 0.5, 0.6), box("cloth", 0, 0.5, 0, 0.1, 0.01, 0.6)],
  /** A dining table with its chairs. */
  round: (w, _d, many) => {
    const top = Math.max(1, w - 1.3);
    const seats = many ?? Math.max(4, Math.min(12, Math.round(((top + 0.6) * Math.PI) / 0.75)));
    return [
      tube("dark", 0, 0, 0, 0.5, 0.7),
      tube("wall", 0, 0.7, 0, top, 0.05),
      ...Array.from({ length: seats }, (_, i) => {
        const a = (i / seats) * Math.PI * 2;
        return tube(
          "cloth",
          Math.cos(a) * (top / 2 + 0.28),
          0,
          Math.sin(a) * (top / 2 + 0.28),
          0.42,
          0.48,
        );
      }),
    ];
  },
  long: (w, d, many) => {
    const deep = Math.max(0.7, d - 1.5);
    const side = Math.max(1, many === undefined ? Math.floor(w / 0.7) : Math.ceil(many / 2));
    const gap = (w - 0.3) / side;
    const row = (count: number, back: 1 | -1) =>
      Array.from({ length: count }, (_, i) => (i - (side - 1) / 2) * gap).flatMap((x) =>
        chair(x, back * (deep / 2 + 0.2), back),
      );
    return [
      ...table(w - 0.2, deep, "wall"),
      ...row(side, 1),
      ...row(many === undefined ? side : many - side, -1),
    ];
  },
  square: (w, _d, many = 8) => {
    const top = Math.max(0.9, w - 1.5);
    const side = Math.ceil(many / 4);
    const spots = Array.from({ length: many }, (_, i) => ({
      edge: i % 4,
      at: (Math.floor(i / 4) - (side - 1) / 2) * (top / side),
    }));
    return [
      ...table(top, top, "wall"),
      ...spots.map(({ edge, at }): Piece => {
        const out = top / 2 + 0.22;
        const [x, z] = (
          [
            [at, out],
            [out, at],
            [at, -out],
            [-out, at],
          ] as const
        )[edge]!;
        return tube("cloth", x, 0, z, 0.42, 0.48);
      }),
    ];
  },
  /** The platform a couple marries on: four posts and a canopy. */
  poruwa: (w, d) => [
    box("wood", 0, 0, 0, w, 0.35, d),
    ...(
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const
    ).map(([x, z]) => tube("wall", x * (w / 2 - 0.15), 0.35, z * (d / 2 - 0.15), 0.12, 2)),
    box("cloth", 0, 2.35, 0, w, 0.16, d),
  ],
  dance: (w, d) => [
    box("wood", 0, 0, 0, w, 0.04, d),
    ...[-1, 1].map((x) => box("dark", x * (w / 2 - 0.03), 0, 0, 0.06, 0.06, d)),
    ...[-1, 1].map((z) => box("dark", 0, 0, z * (d / 2 - 0.03), w, 0.06, 0.06)),
  ],
  music: (w, d) => [
    ...[-1, 1].map((x) => box("dark", x * (w / 2 - 0.3), 0, 0, 0.5, 1.3, 0.45)),
    ...table(Math.max(0.8, w - 1.6), 0.6, "dark").map((p): Piece => ({
      ...p,
      at: [p.at[0], p.at[1], p.at[2] + d / 6],
    })),
  ],
  buffet: (w, d) => [
    ...table(w, Math.min(d, 0.9), "wall", 0.85),
    ...Array.from(
      { length: Math.max(1, Math.floor(w / 0.8)) },
      (_, i, all = Math.max(1, Math.floor(w / 0.8))) =>
        box("metal", (i - (all - 1) / 2) * 0.8, 0.85, 0, 0.55, 0.22, 0.4),
    ),
  ],
  cake: () => [
    ...table(0.9, 0.9, "cloth"),
    tube("wall", 0, 0.74, 0, 0.6, 0.22),
    tube("wall", 0, 0.96, 0, 0.44, 0.2),
    tube("wall", 0, 1.16, 0, 0.28, 0.18),
  ],
  gifts: (w) => [
    ...table(Math.max(1, w - 0.6), 0.8, "wall"),
    box("cloth", -0.35, 0.74, 0, 0.36, 0.3, 0.36),
    box("dark", 0.1, 0.74, 0.05, 0.3, 0.2, 0.3),
    box("wood", 0.45, 0.74, -0.05, 0.26, 0.36, 0.26),
  ],
  backdrop: (w, d) => [
    box("cloth", 0, 0, -d / 2 + 0.15, w - 0.2, 2.3, 0.1),
    tube("leaf", -w / 2 + 0.4, 0, 0.1 - d / 4, 0.45, 0.9),
    tube("leaf", w / 2 - 0.4, 0, 0.1 - d / 4, 0.45, 0.9),
  ],
  /** A small walled room, cut open like the hall. */
  booth: (w, d) => [
    box("wall", 0, 0, -d / 2 + 0.05, w, 1.15, 0.1),
    box("wall", -w / 2 + 0.05, 0, 0, 0.1, 1.15, d),
    box("wall", w / 2 - 0.05, 0, 0, 0.1, 1.15, d),
    box("wall", -w / 4 - 0.25, 0, d / 2 - 0.05, w / 2 - 0.5, 1.15, 0.1),
    box("wall", w / 4 + 0.25, 0, d / 2 - 0.05, w / 2 - 0.5, 1.15, 0.1),
  ],
  lift: (w, d) => [
    box("metal", 0, 0, 0, w - 0.1, 1.3, d - 0.1),
    box("dark", 0, 0, d / 2 - 0.04, 0.9, 1.15, 0.06),
  ],
};

/** Words people use for things, and the model that looks like it. The first match counts. */
const WORDS: ReadonlyArray<readonly [RegExp, keyof typeof MODELS]> = [
  [/project/iu, "projector"],
  [/board/iu, "board"],
  [/comput|laptop|desktop|monitor|\bpc\b|\btv\b|screen/iu, "computer"],
  [/print|scan|copier|riso/iu, "printer"],
  [/speaker|sound|amp|mic/iu, "speaker"],
  [/\bfan|cooler|\bac\b|air ?con/iu, "fan"],
  [/shel|book|librar/iu, "shelf"],
  [/cupboard|cabinet|almirah|locker|safe|fridge/iu, "cupboard"],
  [/piano|organ|keyboard|music/iu, "piano"],
  [/sofa|couch/iu, "sofa"],
  [/plant|flower/iu, "plant"],
  [/desk/iu, "desk"],
  [/table/iu, "table"],
  [/chair|seat|stool|bench/iu, "chair"],
];
export const kindFor = (...words: ReadonlyArray<string>): string =>
  WORDS.find(([pattern]) => words.some((w) => pattern.test(w)))?.[1] ?? "box";

/** `w` and `d` in metres, for the things that come in sizes. */
export const modelOf = (kind: string, w = 1.6, d = 0.8, seats?: number): ReadonlyArray<Piece> =>
  (MODELS[kind] ?? MODELS.box!)(w, d, seats);
