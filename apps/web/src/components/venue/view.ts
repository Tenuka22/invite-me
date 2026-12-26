import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import { modelOf, type Piece, type Tone } from "./furniture";
import {
  type Block,
  boundsOf,
  type Campus,
  clashes,
  doorsOf,
  doorstepsOf,
  groundRect,
  holds,
  type Item,
  type Level,
  overlaps,
  type Path,
  type Point,
  type Rect,
  rectsOf,
  toGround,
  toPlanStep,
  wallsOf,
} from "./layout";

export type Picked = { readonly kind: "block" | "space" | "item" | "path"; readonly id: string };
export type Palette = Readonly<
  Record<Tone | "ground" | "grid" | "selected" | "clash" | "sky" | "light", string>
>;

export interface CampusEvents {
  readonly onSelect: (picked: Picked | null) => void;
  /** A building was opened by a double press. */
  readonly onOpen: (blockId: string) => void;
  /** Something was dropped a number of squares further: on the ground for a building, on its own plan for a room or a thing. */
  readonly onMove: (picked: Picked, step: Point) => void;
  /** A path was drawn to its end. */
  readonly onPath: (points: ReadonlyArray<Point>) => void;
  /** How long the path being drawn is, in metres, or null when none is. */
  readonly onDrawing: (metres: number | null) => void;
}

export interface Look {
  /** The building that is open, and the floor to stand on. Null looks at the whole ground. */
  readonly inside: {
    readonly blockId: string;
    readonly levelId: string;
    /** Every floor of the building at once, lifted apart so that one can look into each. */
    readonly apart?: boolean | undefined;
  } | null;
  readonly selected: Picked | null;
  readonly drawing: boolean;
  /** False only looks: nothing can be moved. */
  readonly editable: boolean;
}

const STOREY = 3.2;
const SLAB = 0.18;
const WALL = 0.14;
/** Walls of the open floor are cut at this height, so one can look in. */
const CUT = 1.15;
const SILL = 0.9;
const LINTEL = 2.3;
const DOOR = 1.2;
const DRAG_SLOP = 5;
const GLIDE_MS = 450;

interface Drag {
  readonly picked: Picked;
  readonly from: THREE.Vector3;
  readonly plane: THREE.Plane;
  readonly fine: boolean;
  readonly block: Block;
  step: Point;
}

/**
 * The campus as a model on a table: the ground, its paths and every building, with one building open when asked. Plain three.js. It draws
 * only when something changed, keeps every building in a few instanced meshes, and knows nothing about where the data comes from.
 */
export class CampusView {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(38, 1, 1, 2000);
  private readonly controls: OrbitControls;
  private readonly sun = new THREE.DirectionalLight(0xffffff, 2.4);
  private readonly fill = new THREE.HemisphereLight(0xffffff, 0x888888, 1.5);
  private readonly blocks = new Map<string, THREE.Group>();
  private readonly paths = new THREE.Group();
  private readonly sketch = new THREE.Group();
  private readonly ground: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private readonly grid = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5 }),
  );
  private readonly labels: HTMLDivElement;
  private readonly materials: Record<Tone, THREE.MeshStandardMaterial>;
  private readonly marked = new THREE.MeshStandardMaterial({
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  private readonly wrong = new THREE.MeshStandardMaterial({
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  private readonly unseen = new THREE.MeshBasicMaterial({ visible: false });
  private readonly shapes = {
    box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 18).translate(0, 0.5, 0),
  };
  private readonly tags: Array<{ readonly at: THREE.Vector3; readonly el: HTMLDivElement }> = [];
  private readonly watch: ResizeObserver;
  private readonly calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  private campus: Campus = { blocks: [], paths: [] };
  private look: Look = { inside: null, selected: null, drawing: false, editable: true };
  private frame = 0;
  private glide: {
    readonly start: number;
    readonly from: [THREE.Vector3, THREE.Vector3];
    readonly to: [THREE.Vector3, THREE.Vector3];
  } | null = null;
  private press: {
    readonly x: number;
    readonly y: number;
    readonly hit: { picked: Picked; block: Block | null; at: THREE.Vector3 } | null;
    readonly ground: Point | null;
  } | null = null;
  private drag: Drag | null = null;
  private drawn: Array<Point> = [];
  private pointer: Point | null = null;
  private framed = false;
  private looked = false;

  constructor(
    private readonly host: HTMLElement,
    private readonly unit: number,
    palette: Palette,
    private readonly on: CampusEvents,
    /** How finely a thing on a floor moves, in squares. */
    private readonly fine = 0.1,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = this.renderer.domElement;
    canvas.style.cssText = "display:block;position:absolute;inset:0;touch-action:none;outline:none";
    this.labels = document.createElement("div");
    this.labels.setAttribute("aria-hidden", "true");
    this.labels.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
    host.append(canvas, this.labels);

    const tones: ReadonlyArray<Tone> = [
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
    ];
    this.materials = Object.fromEntries(
      tones.map((t) => [
        t,
        new THREE.MeshStandardMaterial({
          roughness: t === "glass" ? 0.15 : 0.92,
          transparent: t === "glass",
          opacity: t === "glass" ? 0.35 : 1,
        }),
      ]),
    ) as Record<Tone, THREE.MeshStandardMaterial>;

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ roughness: 1 }),
    );
    this.ground.receiveShadow = true;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(
      this.ground,
      this.grid,
      this.sun,
      this.sun.target,
      this.fill,
      this.paths,
      this.sketch,
    );

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.maxPolarAngle = Math.PI / 2.15;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 900;
    this.controls.addEventListener("change", this.draw);
    this.controls.addEventListener("start", this.moved);
    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointermove", this.onMovePointer);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointercancel", this.onCancel);
    canvas.addEventListener("dblclick", this.onDouble);
    this.watch = new ResizeObserver(() => this.resize());
    this.watch.observe(host);
    this.paint(palette);
    this.resize();
  }

  paint(palette: Palette) {
    for (const [tone, material] of Object.entries(this.materials))
      material.color.set(palette[tone as Tone]);
    this.marked.color.set(palette.selected);
    this.marked.emissive.set(palette.selected).multiplyScalar(0.5);
    this.wrong.color.set(palette.clash);
    this.ground.material.color.set(palette.ground);
    this.scene.background = new THREE.Color(palette.sky);
    this.scene.fog = new THREE.Fog(palette.sky, 180, 700);
    this.fill.color.set(palette.light);
    this.fill.groundColor.set(palette.ground);
    this.grid.material.color.set(palette.grid);
    this.lay();
    this.draw();
  }

  show(campus: Campus, look: Look) {
    const place = ({ inside }: Look) =>
      inside && `${inside.blockId} ${inside.apart ? "" : inside.levelId}`;
    const moved = place(this.look) !== place(look);
    if (this.look.drawing && !look.drawing) this.dropSketch();
    // The first thing worth looking at sets the camera; an empty ground does not.
    const first = this.campus.blocks.length === 0 && campus.blocks.length > 0;
    const more = !first && look.inside === null && campus.blocks.length > this.campus.blocks.length;
    this.campus = campus;
    this.look = look;
    this.build();
    if (first) this.framed = false;
    if (!this.framed || moved || more) this.fit(this.framed);
    this.renderer.domElement.style.cursor = look.drawing ? "crosshair" : "grab";
  }

  /** Looks at everything, or at the open building. */
  fit(slowly = true) {
    if (this.host.clientWidth === 0) return;
    this.looked = false;
    const rects = this.focus();
    const all = boundsOf(rects);
    const u = this.unit;
    const open = this.openLevel();
    const apart = open !== null && this.isApart(open.block);
    const heights = open
      ? (apart ? open.block.levels : [open.level]).map((l) => this.heightOf(open.block, l))
      : [0];
    const [low, high] = [Math.min(...heights), Math.max(...heights)];
    const target = new THREE.Vector3(
      (all.x + all.w / 2) * u,
      (low + high) / 2,
      (all.y + all.d / 2) * u,
    );
    // An open floor is seen from the side that is at the bottom of its plan, so left and right are the same on both.
    const lean = (
      open
        ? new THREE.Vector3(0, apart ? 0.8 : 1.25, apart ? 1 : 0.85)
        : new THREE.Vector3(0.62, 0.72, 0.95)
    ).normalize();
    if (open)
      lean.applyAxisAngle(new THREE.Vector3(0, 1, 0), (-open.block.site.turn * Math.PI) / 2);
    // Far enough that every corner, walls included, is inside the picture with some air round it.
    const top = open
      ? high + CUT
      : Math.max(
          STOREY,
          ...this.campus.blocks.flatMap((b) => b.levels.map((l) => this.heightOf(b, l) + STOREY)),
        ) + 3;
    const corners = [all.x, all.x + all.w].flatMap((x) =>
      [all.y, all.y + all.d].flatMap((y) =>
        [low, top].map((h) => new THREE.Vector3(x * u, h, y * u)),
      ),
    );
    const eye = this.camera.clone();
    let away = 12;
    for (; away < 850; away *= 1.06) {
      eye.position.copy(target).addScaledVector(lean, away);
      eye.lookAt(target);
      eye.updateMatrixWorld();
      const fits = corners.every((corner) => {
        const p = corner.clone().project(eye);
        return (
          p.z < 1 &&
          Math.abs(p.x) < (open ? 0.9 : 0.8) &&
          Math.abs(p.y) < (open && !apart ? 0.86 : 0.76)
        );
      });
      if (fits) break;
    }
    this.framed = true;
    this.go(target.clone().addScaledVector(lean, away), target, slowly);
  }

  /** Ends the path being drawn. Fewer than two points is no path. */
  finishPath() {
    const points = this.drawn;
    this.dropSketch();
    if (points.length > 1) this.on.onPath(points);
  }
  /** Takes the last point back. Says whether there was one. */
  undoPoint(): boolean {
    const had = this.drawn.length > 0;
    this.drawn.pop();
    this.layPaths();
    this.tellLength();
    return had;
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.watch.disconnect();
    this.controls.dispose();
    this.renderer.domElement.remove();
    this.labels.remove();
    for (const group of this.blocks.values()) this.clear(group);
    this.clear(this.paths);
    this.clear(this.sketch);
    this.grid.geometry.dispose();
    this.grid.material.dispose();
    this.ground.geometry.dispose();
    for (const m of [
      ...Object.values(this.materials),
      this.marked,
      this.wrong,
      this.unseen,
      this.ground.material,
    ])
      m.dispose();
    for (const g of Object.values(this.shapes)) g.dispose();
    this.renderer.dispose();
  }

  // ---- building the model

  private openLevel() {
    const inside = this.look.inside;
    const block = inside && this.campus.blocks.find((b) => b.id === inside.blockId);
    const level = block && inside && block.levels.find((l) => l.id === inside.levelId);
    return block && level ? { block, level } : null;
  }

  private focus(): ReadonlyArray<Rect> {
    const open = this.openLevel();
    const blocks = open ? [open.block] : this.campus.blocks;
    const rects = blocks.flatMap((b) => rectsOf(b).map((r) => groundRect(b.site, r)));
    if (open) return rects;
    const dots = this.campus.paths.flatMap((p) =>
      p.points.map((q) => ({ x: q.x, y: q.y, w: 0, d: 0 })),
    );
    return rects.length + dots.length === 0
      ? [{ x: -8, y: -6, w: 16, d: 12 }]
      : [...rects, ...dots];
  }

  /** Storeys are counted from the lowest one there is, so a building with a basement stands on its lowest floor. */
  private heightOf(block: Block, level: Level): number {
    const lowest = Math.min(0, ...block.levels.map((l) => l.level));
    // Lifted apart, a floor clears the one under it when seen from in front.
    const storey = this.isApart(block)
      ? Math.max(2 * STOREY, boundsOf(rectsOf(block)).d * this.unit * 0.85)
      : STOREY;
    return (level.level - lowest) * storey;
  }

  private isApart(block: Block): boolean {
    return this.look.inside?.blockId === block.id && this.look.inside.apart === true;
  }

  private build() {
    const wrong = clashes(this.campus.blocks);
    for (const [id, group] of this.blocks) {
      if (this.campus.blocks.some((b) => b.id === id)) continue;
      this.clear(group);
      this.scene.remove(group);
      this.blocks.delete(id);
    }
    this.clearTags();
    // A floor lifted into the air would lay a shadow over everything under it.
    this.sun.castShadow = this.look.inside?.apart !== true;
    for (const block of this.campus.blocks) this.buildBlock(block, wrong.has(block.id));
    this.layPaths();
    this.lay();
    this.draw();
  }

  private buildBlock(block: Block, wrong: boolean) {
    const u = this.unit;
    const group = this.blocks.get(block.id) ?? new THREE.Group();
    this.clear(group);
    this.blocks.set(block.id, group);
    this.scene.add(group);
    group.position.set(block.site.x * u, 0, block.site.y * u);
    group.rotation.y = -block.site.turn * (Math.PI / 2);

    const open =
      this.look.inside?.blockId === block.id
        ? block.levels.find((l) => l.id === this.look.inside!.levelId)
        : undefined;
    const apart = this.isApart(block);
    const pieces: Array<Piece> = [];
    const levels = [...block.levels]
      .sort((a, b) => a.level - b.level)
      .filter((l) => !open || apart || l.level <= open.level);
    const selected = this.look.selected;

    for (const level of levels) {
      const base = this.heightOf(block, level);
      // There are no roofs: the highest floor is always open to look into.
      const here = level === open || apart || level === levels.at(-1);
      for (const space of level.spaces)
        for (const r of space.rects)
          pieces.push({
            shape: "box",
            tone: space.busy ? "busy" : (space.surface ?? "floor"),
            at: [(r.x + r.w / 2) * u, base, (r.y + r.d / 2) * u],
            size: [r.w * u, SLAB, r.d * u],
          });
      if (!level.open)
        this.wallPieces(level, base + SLAB, here, level.level === 0 || level === levels[0], pieces);
      // A garden has nothing over it, so what stands there is seen from outside too.
      if (here || level.open)
        for (const item of level.items) this.itemPieces(item, base + SLAB, pieces);
      if (here || level.open) continue;
      for (const r of level.spaces.flatMap((s) => s.rects)) {
        const top = base + STOREY;
        pieces.push({
          shape: "box",
          tone: "slab",
          at: [(r.x + r.w / 2) * u, top - SLAB, (r.y + r.d / 2) * u],
          size: [r.w * u + WALL, SLAB, r.d * u + WALL],
        });
      }
    }
    if (block.levels.every((l) => l.spaces.length === 0)) {
      const r = boundsOf([]);
      pieces.push({
        shape: "box",
        tone: "slab",
        at: [(r.x + r.w / 2) * u, 0, (r.y + r.d / 2) * u],
        size: [r.w * u, SLAB, r.d * u],
      });
    }
    this.instance(group, pieces);

    const shown = apart ? block.levels : open ? [open] : [];
    // What can be pressed, and what is marked, are plain boxes over the model.
    const cover = (r: Rect, y: number, h: number, material: THREE.Material, picked?: Picked) => {
      const mesh = new THREE.Mesh(this.shapes.box, material);
      mesh.position.set((r.x + r.w / 2) * u, y, (r.y + r.d / 2) * u);
      mesh.scale.set(r.w * u + 0.08, h, r.d * u + 0.08);
      if (picked) mesh.userData = { picked, block };
      group.add(mesh);
    };
    for (const open of shown) {
      const base = this.heightOf(block, open) + SLAB;
      if (apart) {
        const all = boundsOf(open.spaces.flatMap((s) => s.rects));
        this.tag(block, { x: all.x, y: all.y + all.d }, base + CUT + 0.4, open.label);
      }
      for (const space of open.spaces) {
        const picked: Picked = { kind: "space", id: space.id };
        const chosen = selected?.kind === "space" && selected.id === space.id;
        const bad = open.spaces.some(
          (o) => o !== space && o.rects.some((a) => space.rects.some((b) => overlaps(a, b))),
        );
        for (const r of space.rects) {
          if (!space.fixed) cover(r, base, 0.04, this.unseen, picked);
          if (bad) cover(r, base, 0.07, this.wrong);
          else if (chosen) cover(r, base, 0.06, this.marked);
        }
        const all = boundsOf(space.rects);
        if (!space.fixed)
          this.tag(
            block,
            { x: all.x + all.w / 2, y: all.y + all.d / 2 },
            base + CUT + 0.5,
            space.name,
            space.note,
          );
      }
      for (const item of open.items) {
        if (item.fixed) continue;
        const size = {
          w: Math.max((item.w ?? 0) * u, 0.9) / u,
          d: Math.max((item.d ?? 0) * u, 0.9) / u,
        };
        const r = { x: item.x - size.w / 2, y: item.y - size.d / 2, ...size };
        cover(r, base, 1.2, this.unseen, { kind: "item", id: item.id });
        if (selected?.kind === "item" && selected.id === item.id) {
          cover(r, base, 1.25, this.marked);
          this.tag(block, item, base + 1.7, item.name);
        } else if (item.mark) this.tag(block, item, base + 0.9, item.mark);
      }
    }
    if (!open) {
      const picked: Picked = { kind: "block", id: block.id };
      const chosen = selected?.kind === "block" && selected.id === block.id;
      const tops = rectsOf(block).map((r) => ({
        r,
        h: Math.max(
          1,
          ...block.levels
            .filter((l) => l.spaces.some((s) => s.rects.includes(r)))
            .map(
              (l) => this.heightOf(block, l) + (l.open ? 0.4 : l === levels.at(-1) ? CUT : STOREY),
            ),
        ),
      }));
      for (const { r, h } of tops) {
        cover(r, 0, h, this.unseen, picked);
        if (wrong) cover(r, 0, h, this.wrong);
        else if (chosen) cover(r, 0, h, this.marked);
      }
      const all = boundsOf(rectsOf(block));
      const high = Math.max(...tops.map((t) => t.h)) + 0.8;
      // At the back wall, so that it hides nothing inside.
      this.tag(block, { x: all.x + all.w / 2, y: all.y }, high, block.name);
    }
  }

  private wallPieces(level: Level, base: number, cut: boolean, ground: boolean, out: Array<Piece>) {
    const u = this.unit;
    const walls = wallsOf(level.spaces);
    const doors = ground && !level.doors ? doorsOf(walls) : new Map();
    const full = STOREY - SLAB;
    const put = (
      wall: { x: number; y: number; along: "x" | "y" },
      from: number,
      to: number,
      y: number,
      h: number,
      tone: Tone,
      thick = WALL,
    ) => {
      if (to - from < 0.01 || h <= 0) return;
      const mid = (from + to) / 2;
      const [x, z] =
        wall.along === "x" ? [wall.x * u + mid, wall.y * u] : [wall.x * u, wall.y * u + mid];
      out.push({
        shape: "box",
        tone,
        at: [x, base + y, z],
        size: wall.along === "x" ? [to - from, h, thick] : [thick, h, to - from],
      });
    };
    for (const wall of walls) {
      const long = wall.length * u;
      const inner = wall.before !== null && wall.after !== null;
      const door = inner || doors.get((wall.before ?? wall.after)!) === wall;
      const own = inner || !ground ? [] : (level.doors ?? []).filter((d) => holds(wall, d));
      const gaps: ReadonlyArray<[number, number]> =
        own.length > 0
          ? own
              .map((d): [number, number] => {
                const from = (wall.along === "x" ? d.x - wall.x : d.y - wall.y) * u;
                return [from, from + d.length * u];
              })
              .sort((a, b) => a[0] - b[0])
          : door && long > DOOR + 0.4
            ? [[long / 2 - DOOR / 2, long / 2 + DOOR / 2]]
            : [];
      // Corners meet because every wall runs half its thickness on.
      const [start, end] = [-WALL / 2, long + WALL / 2];
      // The wall between the doorways.
      const runs = [
        ...gaps.map((g, i): [number, number] => [i === 0 ? start : gaps[i - 1]![1], g[0]]),
        [gaps.at(-1)?.[1] ?? start, end] as [number, number],
      ];
      if (cut) {
        for (const [from, to] of runs) put(wall, from, to, 0, CUT, "wall");
        continue;
      }
      if (inner) {
        put(wall, start, end, 0, full, "wall");
        continue;
      }
      // Outside: a low wall, a run of windows between posts, and a beam. The door takes its own piece out.
      for (const [from, to] of runs) {
        put(wall, from, to, 0, SILL, "wall");
        put(wall, from, to, SILL, LINTEL - SILL, "glass", WALL / 3);
        const posts = Math.max(1, Math.round((to - from) / 2.4));
        for (let i = 0; i <= posts; i++) {
          const at = Math.min(to - 0.11, Math.max(from + 0.11, from + ((to - from) * i) / posts));
          put(wall, at - 0.11, at + 0.11, SILL, LINTEL - SILL, "wall");
        }
      }
      for (const [from, to] of gaps) put(wall, from, to, 0, LINTEL, "door", WALL / 2);
      put(wall, start, end, LINTEL, full - LINTEL, "wall");
    }
  }

  private itemPieces(item: Item, base: number, out: Array<Piece>) {
    const u = this.unit;
    const turn = item.turn * (Math.PI / 2);
    const [cos, sin] = [Math.round(Math.cos(turn)), Math.round(Math.sin(turn))];
    const flip = item.turn % 2 === 1;
    for (const p of modelOf(
      item.kind,
      (flip ? item.d : item.w) === undefined ? undefined : (flip ? item.d! : item.w!) * u,
      (flip ? item.w : item.d) === undefined ? undefined : (flip ? item.w! : item.d!) * u,
      item.seats,
    )) {
      const [x, y, z] = p.at;
      const [w, h, d] = p.size;
      out.push({
        ...p,
        at: [item.x * u + x * cos - z * sin, base + y, item.y * u + x * sin + z * cos],
        size: flip ? [d, h, w] : [w, h, d],
      });
    }
  }

  private instance(group: THREE.Group, pieces: ReadonlyArray<Piece>) {
    const sorted = new Map<string, Array<Piece>>();
    for (const p of pieces)
      sorted.set(`${p.shape} ${p.tone}`, [...(sorted.get(`${p.shape} ${p.tone}`) ?? []), p]);
    const m = new THREE.Matrix4();
    for (const list of sorted.values()) {
      const { shape, tone } = list[0]!;
      const mesh = new THREE.InstancedMesh(this.shapes[shape], this.materials[tone], list.length);
      list.forEach((p, i) => mesh.setMatrixAt(i, m.makeScale(...p.size).setPosition(...p.at)));
      mesh.castShadow = tone !== "glass";
      mesh.receiveShadow = true;
      mesh.userData = { own: false };
      group.add(mesh);
    }
  }

  private layPaths() {
    this.clear(this.paths);
    this.clear(this.sketch);
    const selected = this.look.selected;
    for (const path of this.campus.paths)
      this.strip(
        this.paths,
        path,
        selected?.kind === "path" && selected.id === path.id ? this.marked : null,
      );
    if (this.look.drawing) {
      const points = this.pointer ? [...this.drawn, this.pointer] : this.drawn;
      if (points.length > 0) this.strip(this.sketch, { id: "", width: 1, points }, this.marked);
    }
    this.draw();
  }

  private strip(group: THREE.Group, path: Path, over: THREE.Material | null) {
    const u = this.unit;
    const wide = path.width * u;
    const put = (
      shape: "box" | "tube",
      x: number,
      z: number,
      w: number,
      d: number,
      turn: number,
      material: THREE.Material,
      y: number,
    ) => {
      const mesh = new THREE.Mesh(this.shapes[shape], material);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, 0.05, d);
      mesh.rotation.y = turn;
      mesh.receiveShadow = true;
      if (path.id !== "")
        mesh.userData = { picked: { kind: "path", id: path.id } satisfies Picked, block: null };
      group.add(mesh);
    };
    for (const [y, material] of over
      ? ([
          [0.01, this.materials.path],
          [0.03, over],
        ] as const)
      : ([[0.01, this.materials.path]] as const)) {
      path.points.forEach((p, i) => {
        put("tube", p.x * u, p.y * u, wide, wide, 0, material, y);
        const q = path.points[i + 1];
        if (!q) return;
        const [dx, dz] = [(q.x - p.x) * u, (q.y - p.y) * u];
        put(
          "box",
          p.x * u + dx / 2,
          p.y * u + dz / 2,
          Math.hypot(dx, dz),
          wide,
          -Math.atan2(dz, dx),
          material,
          y,
        );
      });
    }
  }

  /** The ground reaches well past everything on it. */
  private lay() {
    const all = boundsOf([
      ...this.campus.blocks.flatMap((b) => rectsOf(b).map((r) => groundRect(b.site, r))),
      ...this.campus.paths.flatMap((p) => p.points.map((q) => ({ x: q.x, y: q.y, w: 0, d: 0 }))),
    ]);
    const u = this.unit;
    const span = Math.ceil(Math.max(all.w, all.d, 24) / 10) * 10 + 160;
    const middle = { x: Math.round(all.x + all.w / 2), y: Math.round(all.y + all.d / 2) };
    this.ground.scale.set(3000, 1, 3000);
    this.ground.position.set(middle.x * u, -0.12, middle.y * u);
    this.grid.position.set(middle.x * u, 0, middle.y * u);
    this.grid.visible = this.look.editable;
    if (this.grid.userData.span !== span) {
      // In short pieces: some graphics drivers drop a line that runs from far behind the eye to far ahead of it.
      const [half, piece] = [span / 2, 10];
      const points: Array<number> = [];
      for (let line = -half; line <= half; line++)
        for (let at = -half; at < half; at += piece)
          points.push(
            line * u,
            0,
            at * u,
            line * u,
            0,
            (at + piece) * u,
            at * u,
            0,
            line * u,
            (at + piece) * u,
            0,
            line * u,
          );
      this.grid.geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
      this.grid.geometry.computeBoundingSphere();
      this.grid.userData.span = span;
    }
    const reach = (Math.max(all.w, all.d, 12) * u) / 2 + 12;
    this.sun.target.position.set(middle.x * u, 0, middle.y * u);
    this.sun.position
      .copy(this.sun.target.position)
      .add(new THREE.Vector3(-0.55, 1, 0.42).multiplyScalar(reach * 2));
    const eye = this.sun.shadow.camera;
    [eye.left, eye.right, eye.top, eye.bottom, eye.near, eye.far] = [
      -reach,
      reach,
      reach,
      -reach,
      1,
      reach * 5,
    ];
    eye.updateProjectionMatrix();
  }

  private clear(group: THREE.Group) {
    for (let child = group.children[0]; child; child = group.children[0]) {
      group.remove(child);
      if (child instanceof THREE.InstancedMesh) child.dispose();
      else if (child instanceof THREE.Mesh && child.userData.own === true) child.geometry.dispose();
    }
  }

  // ---- names

  private tag(block: Block, p: Point, height: number, name: string, note?: string) {
    const at = toGround(block.site, p);
    const el = document.createElement("div");
    el.className = "campus-tag";
    el.append(Object.assign(document.createElement("strong"), { textContent: name }));
    if (note) el.append(Object.assign(document.createElement("span"), { textContent: note }));
    this.labels.append(el);
    this.tags.push({ at: new THREE.Vector3(at.x * this.unit, height, at.y * this.unit), el });
  }
  private clearTags() {
    this.tags.length = 0;
    this.labels.replaceChildren();
  }

  // ---- drawing

  private readonly draw = () => {
    if (this.frame === 0) this.frame = requestAnimationFrame(this.render);
  };

  private readonly render = (now: number) => {
    this.frame = 0;
    if (this.glide) {
      const t = Math.min(1, (now - this.glide.start) / GLIDE_MS);
      const ease = 1 - (1 - t) ** 3;
      this.camera.position.lerpVectors(this.glide.from[0], this.glide.to[0], ease);
      this.controls.target.lerpVectors(this.glide.from[1], this.glide.to[1], ease);
      if (t === 1) this.glide = null;
      this.controls.update();
      if (this.glide) this.draw();
    }
    this.renderer.render(this.scene, this.camera);
    const { clientWidth: w, clientHeight: h } = this.host;
    const p = new THREE.Vector3();
    for (const { at, el } of this.tags) {
      p.copy(at).project(this.camera);
      el.style.visibility = p.z > 1 ? "hidden" : "visible";
      el.style.transform = `translate(${((p.x + 1) / 2) * w}px, ${((1 - p.y) / 2) * h}px) translate(-50%, -50%)`;
    }
  };

  private go(position: THREE.Vector3, target: THREE.Vector3, slowly: boolean) {
    if (!slowly || this.calm.matches) {
      this.glide = null;
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
    } else {
      this.glide = {
        start: performance.now(),
        from: [this.camera.position.clone(), this.controls.target.clone()],
        to: [position, target],
      };
    }
    this.draw();
  }

  private readonly moved = () => {
    this.looked = true;
  };

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (w === 0 || h === 0) return;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // A phone that is turned shows it all again, unless one has looked for oneself.
    if (!this.framed || !this.looked) this.fit(false);
    this.draw();
  }

  // ---- pointing

  private ray(event: { clientX: number; clientY: number }) {
    const box = this.renderer.domElement.getBoundingClientRect();
    const caster = new THREE.Raycaster();
    caster.setFromCamera(
      new THREE.Vector2(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2,
      ),
      this.camera,
    );
    return caster;
  }

  private groundAt(event: PointerEvent): Point | null {
    const at = this.ray(event).ray.intersectPlane(
      new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      new THREE.Vector3(),
    );
    if (!at) return null;
    const free = { x: at.x / this.unit, y: at.z / this.unit };
    // Near a doorstep or the bend of another path, the point goes there: that is how paths join up.
    const joints = [
      ...this.campus.blocks.flatMap(doorstepsOf),
      ...this.campus.paths.flatMap((p) => p.points),
    ];
    const near = joints
      .map((j) => ({ j, far: Math.hypot(j.x - free.x, j.y - free.y) }))
      .sort((a, b) => a.far - b.far)[0];
    return near && near.far < 1.2
      ? { x: near.j.x, y: near.j.y }
      : { x: Math.round(free.x), y: Math.round(free.y) };
  }

  private hitAt(event: { clientX: number; clientY: number }) {
    const open = this.look.inside !== null;
    for (const hit of this.ray(event).intersectObjects(
      [...this.blocks.values(), this.paths],
      true,
    )) {
      const { picked, block } = hit.object.userData as { picked?: Picked; block?: Block | null };
      if (!picked) continue;
      // With a building open, the others are scenery.
      if (open && (picked.kind === "block" || picked.kind === "path")) continue;
      return { picked, block: block ?? null, at: hit.point };
    }
    return null;
  }

  private readonly onDown = (event: PointerEvent) => {
    if (event.button !== 0 || !event.isPrimary) return this.cancelDrag();
    this.glide = null;
    const hit = this.look.drawing ? null : this.hitAt(event);
    this.press = {
      x: event.clientX,
      y: event.clientY,
      hit,
      ground: this.look.drawing ? this.groundAt(event) : null,
    };
    // Moving takes a second press on what is already chosen, so turning the view never moves a building by accident.
    const chosen = this.look.selected;
    if (
      this.look.editable &&
      hit?.block &&
      chosen?.kind === hit.picked.kind &&
      chosen.id === hit.picked.id
    ) {
      this.controls.enabled = false;
      this.renderer.domElement.setPointerCapture(event.pointerId);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -hit.at.y);
      this.drag = {
        picked: hit.picked,
        from: hit.at.clone(),
        plane,
        fine: hit.picked.kind === "item",
        block: hit.block,
        step: { x: 0, y: 0 },
      };
    }
  };

  private readonly onMovePointer = (event: PointerEvent) => {
    if (this.look.drawing && this.press === null) {
      const at = this.groundAt(event);
      if (at && (at.x !== this.pointer?.x || at.y !== this.pointer?.y)) {
        this.pointer = at;
        this.layPaths();
        this.tellLength();
      }
      return;
    }
    const drag = this.drag;
    if (
      !drag ||
      !this.press ||
      Math.hypot(event.clientX - this.press.x, event.clientY - this.press.y) < DRAG_SLOP
    )
      return;
    const at = this.ray(event).ray.intersectPlane(drag.plane, new THREE.Vector3());
    if (!at) return;
    const grid = drag.fine ? this.fine : 1;
    const snap = (v: number) => Math.round(v / this.unit / grid) * grid;
    const onGround = { x: snap(at.x - drag.from.x), y: snap(at.z - drag.from.z) };
    const step =
      drag.picked.kind === "block" ? onGround : toPlanStep(drag.block.site.turn, onGround);
    if (step.x === drag.step.x && step.y === drag.step.y) return;
    drag.step = step;
    const before = this.campus;
    this.campus = {
      ...before,
      blocks: before.blocks.map((b) =>
        b.id === drag.block.id ? shifted(drag.block, drag.picked, step) : b,
      ),
    };
    this.build();
  };

  private readonly onUp = (event: PointerEvent) => {
    const { press, drag } = this;
    this.press = null;
    this.drag = null;
    this.controls.enabled = true;
    if (!press) return;
    if (drag && (drag.step.x !== 0 || drag.step.y !== 0)) {
      // Back to what it was: the owner of the data shows the move, or does not when it refuses it.
      this.campus = {
        ...this.campus,
        blocks: this.campus.blocks.map((b) => (b.id === drag.block.id ? drag.block : b)),
      };
      this.build();
      return this.on.onMove(drag.picked, drag.step);
    }
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) >= DRAG_SLOP) return;
    if (!this.look.drawing) return this.on.onSelect(press.hit?.picked ?? null);
    const last = this.drawn.at(-1);
    if (!press.ground) return;
    // Pressing the last point again ends the path.
    if (last && last.x === press.ground.x && last.y === press.ground.y) return this.finishPath();
    this.drawn.push(press.ground);
    this.pointer = null;
    this.layPaths();
    this.tellLength();
  };

  private readonly onCancel = () => this.cancelDrag();

  private cancelDrag() {
    const drag = this.drag;
    this.press = null;
    this.drag = null;
    this.controls.enabled = true;
    if (!drag) return;
    this.campus = {
      ...this.campus,
      blocks: this.campus.blocks.map((b) => (b.id === drag.block.id ? drag.block : b)),
    };
    this.build();
  }

  private readonly onDouble = (event: MouseEvent) => {
    if (this.look.drawing) return;
    const hit = this.hitAt(event);
    if (hit?.picked.kind === "block") this.on.onOpen(hit.picked.id);
  };

  private dropSketch() {
    this.drawn = [];
    this.pointer = null;
    this.clear(this.sketch);
    this.on.onDrawing(null);
    this.draw();
  }

  private tellLength() {
    const points = this.pointer ? [...this.drawn, this.pointer] : this.drawn;
    this.on.onDrawing(
      points
        .slice(1)
        .reduce((sum, p, i) => sum + Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y), 0) *
        this.unit,
    );
  }
}

/** The building with one thing moved, for showing while it is dragged. */
const shifted = (block: Block, picked: Picked, step: Point): Block => {
  if (picked.kind === "block")
    return {
      ...block,
      site: { ...block.site, x: block.site.x + step.x, y: block.site.y + step.y },
    };
  const by = <A extends Point>(p: A): A => ({ ...p, x: p.x + step.x, y: p.y + step.y });
  return {
    ...block,
    levels: block.levels.map((level) => ({
      ...level,
      spaces: level.spaces.map((s) =>
        picked.kind === "space" && s.id === picked.id ? { ...s, rects: s.rects.map(by) } : s,
      ),
      items: level.items.map((i) => (picked.kind === "item" && i.id === picked.id ? by(i) : i)),
    })),
  };
};
