import type { Side } from "@invite-me/api/invites/party";
import type { Runner } from "@invite-me/api/invites/tag-game";

/*
 * The chase itself, without any drawing. Whoever carries the betel leaf is "it". A catch takes the catcher
 * and the caught out together, to sit on the rim, and the leaf passes to the caught one's side. So the
 * people left running at the end are exactly the difference between the two sides, whatever the players do.
 * Units are those of the leaf artwork: it is about 15 wide, with its stem at (12, 7.5) and its tip below.
 */

export type Point = { x: number; y: number };

export type Face = Point & {
  key: string;
  runner: Runner;
  side: Side;
  vx: number;
  vy: number;
  r: number;
  /** How far off the ground. */
  z: number;
  /**
   * `entering` runs down the stem, `field` is in the chase, `held` stands still for a moment after a
   * catch, `rim` has been caught or has caught someone, `leaving` no longer comes to the wedding.
   */
  state: "entering" | "field" | "held" | "rim" | "leaving";
  /** Seconds in this state. Starts below zero for those waiting their turn on the stem. */
  age: number;
  /** Carries the leaf. */
  it: boolean;
  itFor: number;
  target: Face | null;
  partner: Face | null;
  /** Which of the two in a pair stands on the left. */
  left: boolean;
  slot: number;
  stride: number;
  dodge: number;
  home: Point;
};

export type ChaseEvent = { type: "tag"; by: Face; caught: Face } | { type: "over" };

const STEM_TOP: Point = { x: 13.75, y: 3 };
const NOTCH: Point = { x: 12, y: 7.5 };
/** The tip is too narrow to run in. */
const FLOOR = 17.2;
const LEAF_AREA = 150;
const SPEED = 5.4;
/** Catches one leaf is expected to make; bigger crowds get more leaves. */
const CATCHES_PER_LEAF = 5;
/** Seconds a round should take when there are plenty of people to catch. */
const ROUND = 22;
/** With nobody to chase, the side that came runs a lap. */
const LAP = 3.5;
const HOP = 0.75;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

const other = (side: Side): Side => (side === 1 ? 2 : 1);
const between = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Points along an outline drawn with `M` and relative cubic curves, which is how the leaf is drawn. */
export function outlineOf(path: string, steps = 14): Point[] {
  const [start, ...curves] = path.split("c").map((part) => part.match(/-?(?:\d+\.\d+|\.\d+|\d+)/g)!.map(Number));
  let [x, y] = start as [number, number];
  const points: Point[] = [{ x, y }];
  for (const c of curves as number[][]) {
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const [a, b, d] = [3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3];
      points.push({ x: x + a * c[0]! + b * c[2]! + d * c[4]!, y: y + a * c[1]! + b * c[3]! + d * c[5]! });
    }
    x += c[4]!;
    y += c[5]!;
  }
  return points;
}

type Wall = { depth: number; x: number; y: number };

/** The leaf's edge is measured once on this grid, so running costs next to nothing on a slow phone. */
const GRID = { x: 2, y: 2, step: 0.25, columns: 81, rows: 81 };

function wallAt(outline: readonly Point[], p: Point): Wall {
  let best = Infinity;
  let inside = false;
  let [nx, ny] = [0, 0];
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[i]!;
    const b = outline[j]!;
    const [ex, ey] = [b.x - a.x, b.y - a.y];
    const length = ex * ex + ey * ey;
    const t = length === 0 ? 0 : between(((p.x - a.x) * ex + (p.y - a.y) * ey) / length, 0, 1);
    const [dx, dy] = [p.x - a.x - ex * t, p.y - a.y - ey * t];
    const d = dx * dx + dy * dy;
    if (d < best) [best, nx, ny] = [d, dx, dy];
    if (a.y > p.y !== b.y > p.y && p.x < (ex * (p.y - a.y)) / ey + a.x) inside = !inside;
  }
  const depth = Math.sqrt(best) || 1e-6;
  const sign = inside ? 1 : -1;
  return { depth: depth * sign, x: (nx / depth) * sign, y: (ny / depth) * sign };
}

export class Chase {
  faces: Face[] = [];
  phase: "ready" | "run" | "over" = "ready";
  /** Seconds in this phase. */
  time = 0;
  /** 1 right after a catch, fading to 0: how loudly the rim cheers. */
  cheer = 0;
  /** Where each side is being led, if anyone is leading it. */
  lead: Record<Side, Point | null> = { 1: null, 2: null };
  private events: ChaseEvent[] = [];
  private caught = 0;
  /** Seconds one catch should take. */
  private pace = 4;
  private rim: Point[] = [];
  private readonly random: () => number;
  private readonly outline: readonly Point[];
  private readonly walls: readonly Wall[];

  constructor(outline: readonly Point[], random: () => number = Math.random) {
    this.outline = outline;
    this.walls = Array.from({ length: GRID.columns * GRID.rows }, (_, i) =>
      wallAt(outline, { x: GRID.x + (i % GRID.columns) * GRID.step, y: GRID.y + Math.floor(i / GRID.columns) * GRID.step }),
    );
    this.random = random;
  }

  standing(side: Side): number {
    return this.faces.reduce((n, f) => n + (f.side === side && !f.partner && f.state !== "leaving" ? 1 : 0), 0);
  }

  /** Brings the leaf in line with the replies: new people run in by the stem, others leave and free whoever they were paired with. */
  setRunners(runners: readonly Runner[]) {
    const wanted = new Map(runners.map((runner) => [`${runner.side}:${runner.id}`, runner]));
    for (const face of this.faces) {
      if (face.state === "leaving") continue;
      const runner = wanted.get(face.key);
      wanted.delete(face.key);
      if (runner) {
        face.runner = runner;
        continue;
      }
      if (face.partner) {
        this.enter(face.partner, "field");
        face.partner.partner = null;
        face.partner = null;
      }
      face.it = false;
      this.enter(face, "leaving");
    }
    let queue = 0;
    const gap = between(1.6 / wanted.size, 0.05, 0.22);
    for (const [key, runner] of wanted) {
      this.faces.push({
        key,
        runner,
        side: runner.side,
        ...STEM_TOP,
        vx: 0,
        vy: 0,
        r: 0,
        z: 0,
        state: "entering",
        age: -queue * gap,
        it: false,
        itFor: 0,
        target: null,
        partner: null,
        left: false,
        slot: 0,
        stride: this.random() * 6,
        dodge: this.random(),
        home: NOTCH,
      });
      queue += 1;
    }
    this.place();
    // Someone new to catch: the chase is on again.
    if (this.phase === "over" && this.pairsLeft() > 0) this.run();
  }

  /** Starts a round with everyone back on the leaf. `first` is the side that carries the leaf first. */
  start(first: Side) {
    this.caught = 0;
    for (const face of this.faces) {
      face.partner = null;
      face.it = false;
      if (face.state === "held" || face.state === "rim") this.enter(face, "field");
    }
    this.run();
    const leaves = Math.ceil(this.pairsLeft() / CATCHES_PER_LEAF);
    for (let i = 0; i < leaves; i++) this.passLeaf(i % 2 ? other(first) : first, { x: 12, y: 11 });
  }

  /** The end of a round at once, for people who asked for less motion or don't want to wait. */
  settle() {
    this.phase = "run";
    const [one, two] = ([1, 2] as const).map((side) => this.faces.filter((f) => f.side === side && !f.partner && f.state !== "leaving"));
    for (let i = 0; i < Math.min(one!.length, two!.length); i++) this.pair(one![i]!, two![i]!);
    this.faces = this.faces.filter((f) => f.state !== "leaving");
    this.finish();
    for (const face of this.faces) {
      this.enter(face, face.partner ? "rim" : "field");
      Object.assign(face, { ...this.goal(face), r: this.radius(face), z: 0, vx: 0, vy: 0, age: HOP });
    }
  }

  step(dt: number): ChaseEvent[] {
    this.time += dt;
    this.cheer *= Math.exp(-dt * 2.2);
    if (this.phase === "run") this.keepLeavesMoving();
    for (const face of this.faces) this.move(face, dt);
    this.separate();
    if (this.phase === "run") {
      this.catchSomeone();
      if (this.pairsLeft() === 0 && (this.caught > 0 || this.time > LAP) && !this.faces.some((f) => f.state === "held")) this.finish();
    }
    this.faces = this.faces.filter((f) => f.state !== "leaving" || f.age < 0.6);
    return this.events.splice(0);
  }

  private enter(face: Face, state: Face["state"]) {
    face.state = state;
    face.age = 0;
  }

  private run() {
    this.phase = "run";
    this.time = 0;
    // With several leaves in play some catches happen side by side, so count how many follow one another.
    let inTurn = 0;
    for (let left = this.pairsLeft(); left > 0; left--) inTurn += 1 / Math.ceil(left / CATCHES_PER_LEAF);
    this.pace = between(ROUND / Math.max(1, inTurn), 1.5, 5);
    this.place();
  }

  private finish() {
    this.phase = "over";
    this.time = 0;
    for (const face of this.faces) face.it = false;
    this.place();
    this.events.push({ type: "over" });
  }

  private pairsLeft() {
    return Math.min(this.standing(1), this.standing(2));
  }

  private pair(by: Face, caught: Face) {
    for (const [face, partner] of [[by, caught], [caught, by]] as const) {
      Object.assign(face, { partner, it: false, target: null, slot: this.caught, vx: 0, vy: 0 });
      this.enter(face, "held");
    }
    by.left = by.x <= caught.x;
    caught.left = !by.left;
    this.caught += 1;
  }

  /** Gives a leaf to whoever on this side is nearest. */
  private passLeaf(side: Side, near: Point) {
    let next: Face | null = null;
    for (const face of this.faces) {
      if (face.side !== side || face.it || face.partner || face.state === "leaving") continue;
      if (!next || far(face, near) < far(next, near)) next = face;
    }
    if (next) Object.assign(next, { it: true, itFor: 0, target: null });
  }

  /** People can stop coming in the middle of a round, and take a leaf with them. */
  private keepLeavesMoving() {
    if (this.pairsLeft() > 0 && !this.faces.some((f) => f.it)) this.passLeaf(this.random() < 0.5 ? 1 : 2, { x: 12, y: 11 });
  }

  private catchSomeone() {
    if (this.time < 1) return;
    for (const by of this.faces) {
      // Nobody is caught the moment the leaf changes hands: a few people make a long chase, a crowd a short one.
      if (!by.it || by.state !== "field" || by.itFor < this.pace * 0.6) continue;
      // A leaf carried too long reaches further, and so does every leaf late in a round, so a round always ends.
      const reach = 0.9 + between(by.itFor / this.pace - 2, 0, 2) * 0.6 + between((this.time - ROUND) / 6, 0, 2);
      const caught = this.faces.find((f) => f.side !== by.side && f.state === "field" && f.age > 0.4 && far(f, by) < (f.r + by.r) * reach);
      if (!caught) continue;
      this.pair(by, caught);
      this.cheer = 1;
      this.events.push({ type: "tag", by, caught });
      const leaves = this.faces.reduce((n, f) => n + (f.it ? 1 : 0), 0);
      if (leaves < Math.ceil(this.pairsLeft() / CATCHES_PER_LEAF)) this.passLeaf(caught.side, caught);
    }
  }

  /** Works out where everyone stands when they are not running: the line-up, the rim and the last ones together. */
  private place() {
    const present = this.faces.filter((f) => f.state !== "leaving");
    const sides = ([1, 2] as const).map((side) => present.filter((f) => f.side === side));
    this.rim = this.rimSlots(Math.min(sides[0]!.length, sides[1]!.length));

    let spacing = 2.9;
    let spots = sides.map((_, i) => this.lineUp(spacing, i + 1));
    while (spacing > 0.6 && spots.some((s, i) => s.length < sides[i]!.length)) {
      spacing *= 0.95;
      spots = sides.map((_, i) => this.lineUp(spacing, i + 1));
    }
    this.lineUpRadius = spacing * 0.42;
    sides.forEach((faces, i) => faces.forEach((face, n) => (face.home = spots[i]![n] ?? NOTCH)));
    if (this.phase !== "over") return;

    const alone = present.filter((f) => !f.partner);
    const together = alone.length > 0 ? alone : present.filter((f) => f.left);
    const step = alone.length > 0 ? Math.min(2.5, 4.4 / Math.sqrt(together.length)) : Math.min(3.4, 5 / Math.sqrt(together.length));
    this.togetherRadius = alone.length > 0 ? between(step * 0.52, 0.5, 1.3) : between(step * 0.3, 0.4, 1);
    together.forEach((face, i) => {
      face.home = { x: 12 + Math.cos(i * GOLDEN) * step * Math.sqrt(i), y: 11 + Math.sin(i * GOLDEN) * step * Math.sqrt(i) * 0.85 };
      if (face.partner) face.partner.home = face.home;
    });
  }
  private lineUpRadius = 1;
  private togetherRadius = 1;

  /** Places on one half of the leaf, nearest to the middle of that half first. */
  private lineUp(spacing: number, side: number): Point[] {
    const middle = { x: side === 1 ? 8.2 : 15.8, y: 10.8 };
    const spots: Point[] = [];
    for (let row = 0; row * spacing * 0.87 < 14; row++) {
      for (let i = 0; i < 14; i++) {
        const out = spacing * (0.6 + i + (row % 2) * 0.5);
        const spot = { x: side === 1 ? 12 - out : 12 + out, y: 6 + row * spacing * 0.87 };
        if (spot.y < FLOOR && this.wall(spot).depth > spacing * 0.42) spots.push(spot);
      }
    }
    return spots.sort((a, b) => far(a, middle) - far(b, middle));
  }

  /** Seats for the pairs along the edge of the leaf, from the stem down both sides in turn. */
  private rimSlots(pairs: number): Point[] {
    const half = Math.floor(this.outline.length / 2);
    const sides = [this.outline.slice(0, half + 1), this.outline.slice(half).reverse()];
    const perSide = Math.max(1, Math.ceil(pairs / 2));
    const slots: Point[] = [];
    const runs = sides.map((line) => {
      const usable = line.filter((p) => far(p, NOTCH) > 2.2 && p.y < 19.6);
      const at = [0];
      for (let i = 1; i < usable.length; i++) at.push(at[i - 1]! + far(usable[i]!, usable[i - 1]!));
      return { usable, at };
    });
    const step = Math.min(2.7, runs[0]!.at.at(-1)! / Math.max(1, perSide - 1));
    this.rimRadius = between(step / 3.4, 0.42, 0.72);
    for (let i = 0; i < perSide * 2; i++) {
      const { usable, at } = runs[i % 2]!;
      const n = at.findIndex((d) => d >= Math.floor(i / 2) * step - 0.001);
      slots.push(usable[n === -1 ? usable.length - 1 : n]!);
    }
    return slots;
  }
  private rimRadius = 0.6;

  /** Where a face stands when it is not running. */
  private goal(face: Face): Point {
    const spot = face.partner && !this.isDraw() ? (this.rim[face.slot % this.rim.length] ?? NOTCH) : face.home;
    if (!face.partner) return spot;
    return { x: spot.x + (face.left ? -1 : 1) * this.radius(face) * 0.82, y: spot.y };
  }

  private isDraw() {
    return this.phase === "over" && this.standing(1) + this.standing(2) === 0;
  }

  private radius(face: Face): number {
    if (face.partner) return this.isDraw() ? this.togetherRadius : this.rimRadius;
    if (this.phase === "over") return this.togetherRadius;
    if (this.phase === "ready") return this.lineUpRadius;
    const running = this.standing(1) + this.standing(2);
    return between(Math.sqrt((0.19 * LEAF_AREA) / (running * Math.PI)), 0.52, 1) * (face.it ? 1.12 : 1);
  }

  /** How deep inside the leaf a point is, and the way further in. Negative means outside. */
  private wall(p: Point): Wall {
    const gx = between((p.x - GRID.x) / GRID.step, 0, GRID.columns - 1.001);
    const gy = between((p.y - GRID.y) / GRID.step, 0, GRID.rows - 1.001);
    const at = Math.floor(gy) * GRID.columns + Math.floor(gx);
    const [tx, ty] = [gx % 1, gy % 1];
    const [a, b, c, d] = [this.walls[at]!, this.walls[at + 1]!, this.walls[at + GRID.columns]!, this.walls[at + GRID.columns + 1]!];
    const [wa, wb, wc, wd] = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];
    const x = a.x * wa + b.x * wb + c.x * wc + d.x * wd;
    const y = a.y * wa + b.y * wb + c.y * wc + d.y * wd;
    const length = Math.hypot(x, y) || 1;
    return { depth: a.depth * wa + b.depth * wb + c.depth * wc + d.depth * wd, x: x / length, y: y / length };
  }

  private move(face: Face, dt: number) {
    face.age += dt;
    if (face.state === "entering") return this.runIn(face);
    face.r += ((face.state === "leaving" ? 0 : this.radius(face)) - face.r) * (1 - Math.exp(-dt * 7));
    if (face.state === "leaving") return;
    if (face.state === "held") {
      face.z = Math.sin(Math.min(1, face.age / 0.4) * Math.PI) * face.r * 0.7;
      if (face.age > 0.45) this.enter(face, "rim");
      return;
    }
    if (face.state === "rim") return this.sit(face, dt);
    if (this.phase === "run") this.chase(face, dt);
    else this.gather(face, dt);
  }

  /** Down the stem and onto the leaf. */
  private runIn(face: Face) {
    if (face.age < 0) return;
    const t = Math.min(1, face.age / 0.5);
    face.x = STEM_TOP.x + (NOTCH.x - STEM_TOP.x) * Math.sin((t * Math.PI) / 2);
    face.y = STEM_TOP.y + (NOTCH.y + 1.6 - STEM_TOP.y) * t;
    face.r = this.radius(face) * between(t * 2, 0, 1);
    face.z = Math.abs(Math.sin(t * Math.PI * 2)) * 0.4;
    if (t < 1) return;
    face.vy = SPEED;
    this.enter(face, "field");
  }

  private sit(face: Face, dt: number) {
    const goal = this.goal(face);
    const ease = 1 - Math.exp(-dt * 7);
    face.x += (goal.x - face.x) * ease;
    face.y += (goal.y - face.y) * ease;
    const flight = face.age < HOP ? Math.sin((face.age / HOP) * Math.PI) * 1.6 : 0;
    const joy = this.phase === "over" ? (this.isDraw() ? 0.7 : 0.35) : this.cheer * 0.5;
    face.z = flight + Math.abs(Math.sin(this.time * 6 + face.slot * 0.8)) * face.r * joy;
  }

  /** Standing about before a round, or celebrating after it. */
  private gather(face: Face, dt: number) {
    const [dx, dy] = [face.home.x - face.x, face.home.y - face.y];
    const distance = Math.hypot(dx, dy);
    const speed = Math.min(SPEED * 1.3, distance * 5);
    this.steer(face, distance > 0.02 ? (dx / distance) * speed : 0, distance > 0.02 ? (dy / distance) * speed : 0, 10, dt);
    if (distance > 0.3) this.bounce(face, dt);
    else if (this.phase === "over") face.z = Math.abs(Math.sin(this.time * 5.5 - far(face, { x: 12, y: 11 }) * 0.7)) * face.r * 0.8;
    else face.z = Math.max(0, Math.sin(this.time * 2.4 + face.stride * 7) - 0.75) * face.r * 1.4;
  }

  private chase(face: Face, dt: number) {
    const lead = this.lead[face.side];
    let [x, y] = [0, 0];
    let speed = SPEED;
    if (face.it) {
      face.itFor += dt;
      const effort = face.itFor / this.pace;
      if (!face.target || face.target.state !== "field" || this.random() < dt * 3) face.target = this.pick(face);
      const target = face.target;
      const led = lead && effort < 1.8 && (!target || far(target, face) > 2.4);
      const aim = led ? lead : target ? { x: target.x + target.vx * 0.15, y: target.y + target.vy * 0.15 } : null;
      if (aim) [x, y] = [aim.x - face.x, aim.y - face.y];
      if (led && Math.hypot(x, y) < 0.4) [x, y] = [0, 0];
      // A new carrier takes a breath, then gets faster until someone is caught.
      speed *= face.itFor < 0.35 ? 0.15 : 0.7 + between(effort, 0, 3) * 0.6;
      if (led) speed *= 1.12;
    } else {
      face.dodge -= dt;
      let danger = 0;
      for (const it of this.faces) {
        if (!it.it || it.side === face.side) continue;
        const [dx, dy] = [face.x - it.x, face.y - it.y];
        const d = Math.max(0.3, Math.hypot(dx, dy));
        if (d > 5.5) continue;
        const fear = (1 / d) * (it.target === face ? 3 : 1.6);
        x += (dx / d) * fear;
        y += (dy / d) * fear;
        danger = Math.max(danger, 1 - d / 5.5);
        // Close enough to touch: a quick step to the side.
        if (d < face.r + it.r + 0.7 && face.dodge < 0 && it.itFor < this.pace * 1.3) {
          const turn = dx * it.vy - dy * it.vx > 0 ? 1 : -1;
          face.vx = (dy / d) * turn * SPEED * 1.9 + face.vx * 0.3;
          face.vy = (-dx / d) * turn * SPEED * 1.9 + face.vy * 0.3;
          face.dodge = 1 + this.random() * 1.4;
        }
      }
      if (lead) {
        const [dx, dy] = [lead.x - face.x, lead.y - face.y];
        const d = Math.hypot(dx, dy);
        const pull = (danger > 0.55 ? 0.35 : 1.1) * between((d - 0.8) / 1.5, 0, 1);
        x += (dx / (d || 1)) * pull;
        y += (dy / (d || 1)) * pull;
      }
      const drift = face.stride * 0.21 + face.key.length;
      x += Math.cos(drift) * 0.35;
      y += Math.sin(drift * 1.3) * 0.35;
      speed *= danger > 0 || lead ? 0.75 + between(danger, 0, 0.5) * 0.6 : 0.5;
      // Everyone runs flat out on the lap when there is nobody to run from.
      if (this.pairsLeft() === 0) {
        [x, y] = [-(face.y - 11) + (12 - face.x) * 0.12, face.x - 12 + (11 - face.y) * 0.12];
        speed = SPEED * 1.2;
      }
    }
    const wall = this.wall(face);
    const near = between(1 - (wall.depth - face.r) / 1.4, 0, 1);
    const pace = Math.hypot(x, y) || 1;
    x = x / pace + wall.x * near * 0.9;
    y = y / pace + wall.y * near * 0.9 - between((face.y - FLOOR + 1.2) / 1.2, 0, 1);
    const length = Math.max(1, Math.hypot(x, y));
    const resting = pace === 1 && x === 0 && y === 0;
    this.steer(face, resting ? 0 : (x / length) * speed, resting ? 0 : (y / length) * speed, face.it ? 6.5 : 7.5, dt);
    this.bounce(face, dt);
  }

  /** The nearest one to go after, leaving those another leaf is already chasing. */
  private pick(it: Face): Face | null {
    let best: Face | null = null;
    let least = Infinity;
    for (const face of this.faces) {
      if (face.side === it.side || face.state !== "field") continue;
      let cost = far(face, it);
      if (this.faces.some((f) => f.it && f !== it && f.target === face)) cost += 5;
      if (face === it.target) cost -= 1.5;
      if (cost < least) [best, least] = [face, cost];
    }
    return best;
  }

  private steer(face: Face, vx: number, vy: number, grip: number, dt: number) {
    const ease = 1 - Math.exp(-dt * grip);
    face.vx += (vx - face.vx) * ease;
    face.vy += (vy - face.vy) * ease;
    face.x += face.vx * dt;
    face.y += face.vy * dt;
    this.keepInside(face);
  }

  private keepInside(face: Face) {
    const wall = this.wall(face);
    const over = face.r + 0.25 - wall.depth;
    if (over > 0) {
      face.x += wall.x * over;
      face.y += wall.y * over;
      const into = face.vx * wall.x + face.vy * wall.y;
      if (into < 0) {
        face.vx -= wall.x * into;
        face.vy -= wall.y * into;
      }
    }
    face.y = Math.min(face.y, FLOOR);
  }

  private bounce(face: Face, dt: number) {
    face.stride += Math.hypot(face.vx, face.vy) * dt * 2.6;
    face.z = Math.abs(Math.sin(face.stride)) * face.r * 0.32;
  }

  /** Nobody stands on anybody else. */
  private separate() {
    if (this.phase === "ready") return;
    const field = this.faces.filter((f) => f.state === "field");
    for (let i = 0; i < field.length; i++) {
      for (let j = i + 1; j < field.length; j++) {
        const [a, b] = [field[i]!, field[j]!];
        if (a.side !== b.side && (a.it || b.it)) continue;
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const d = Math.hypot(dx, dy) || 0.01;
        const push = ((a.r + b.r) * 0.96 - d) * 0.25;
        if (push <= 0) continue;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
      }
    }
    if (this.phase === "run") for (const face of field) this.keepInside(face);
  }
}
