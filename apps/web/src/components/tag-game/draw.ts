import type { Side } from "@invite-me/api/invites/party";

import { LEAF, STEM } from "@/components/betel";
import { faceImage } from "@/components/person-avatar";

import type { Face, Point } from "./chase";

/*
 * Draws the people on the leaf. The leaf itself is an SVG under the canvas, so each frame only paints
 * what moves. Faces are rasterised once and reused, which keeps a crowd cheap on a slow phone.
 */

/** The part of the leaf artwork's units the arena shows. */
export const VIEW = { x: 3.2, y: 2.4, width: 17.6, height: 19.4 };

/** What the renderer needs to know about one person, live or replayed. */
export type Sprite = Pick<Face, "side" | "runner" | "x" | "y" | "z" | "r" | "it" | "itFor" | "state">;

type Effect = { kind: "tag" | "fall"; x: number; y: number; vx: number; vy: number; spin: number; age: number; life: number; size: number; colour: string };
type Tag = { key: string; text: string; age: number };

const SIDE_RING: Record<Side, string> = { 1: "#cfe08a", 2: "#e3a21a" };
const INK = "#12392a";
const PAPER = "#f4f8e9";
const BITMAP = 128;
/** Seconds a passed leaf takes to reach its new carrier. */
const PASS = 0.35;

const bitmaps = new Map<string, HTMLCanvasElement | null>();

/** The face, ready to copy onto the canvas, or null while its image is still being read. */
function bitmap(name: string, side: Side, onReady: () => void): HTMLCanvasElement | null {
  const src = faceImage(name, side);
  const known = bitmaps.get(src);
  if (known !== undefined) return known;
  bitmaps.set(src, null);
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = BITMAP;
    canvas.getContext("2d")!.drawImage(image, 0, 0, BITMAP, BITMAP);
    bitmaps.set(src, canvas);
    onReady();
  };
  image.src = src;
  return null;
}

export class Painter {
  private context: CanvasRenderingContext2D;
  private readonly leaf = new Path2D(LEAF);
  private readonly stem = new Path2D(STEM);
  private effects: Effect[] = [];
  private tags: Tag[] = [];
  private lastCatch: Point = { x: 12, y: 11 };
  /** Pixels per leaf unit. */
  private scale = 1;
  private dpr = 1;

  private readonly canvas: HTMLCanvasElement;
  /** Called when a face image arrives, so a still picture can be painted again. */
  private readonly onReady: () => void;

  constructor(canvas: HTMLCanvasElement, onReady: () => void) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d")!;
    this.onReady = onReady;
  }

  resize(width: number) {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.scale = width / VIEW.width;
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(this.scale * VIEW.height * this.dpr);
  }

  /** A burst of small leaves where someone was caught. */
  caught(at: Point) {
    this.lastCatch = { x: at.x, y: at.y };
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2 + Math.random();
      this.effects.push({ kind: "tag", x: at.x, y: at.y, vx: Math.cos(angle) * 4, vy: Math.sin(angle) * 4, spin: angle, age: 0, life: 0.55, size: 0.6, colour: i % 2 ? "#cfe08a" : PAPER });
    }
  }

  /** Leaves come down over the whole arena when the round is won. */
  celebrate(winner: Side | "draw") {
    const colours = winner === "draw" ? ["#cfe08a", "#e3a21a", "#3b8a3e"] : [SIDE_RING[winner], "#cfe08a", "#3b8a3e"];
    for (let i = 0; i < 46; i++) {
      this.effects.push({
        kind: "fall",
        x: VIEW.x + Math.random() * VIEW.width,
        y: VIEW.y - 1 - Math.random() * 9,
        vx: (Math.random() - 0.5) * 1.6,
        vy: 4.5 + Math.random() * 3,
        spin: Math.random() * 6,
        age: 0,
        life: 4,
        size: 0.7 + Math.random() * 0.7,
        colour: colours[i % colours.length]!,
      });
    }
  }

  /** A name beside the face with this id, for a few seconds. */
  name(key: string, text: string) {
    this.tags = [...this.tags.filter((t) => t.key !== key), { key, text, age: 0 }];
  }

  clear() {
    this.effects = [];
    this.tags = [];
  }

  get busy() {
    return this.effects.length > 0 || this.tags.length > 0;
  }

  draw(sprites: readonly Sprite[], dt: number, time: number, lead: Record<Side, Point | null>) {
    const c = this.context;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const unit = this.scale * this.dpr;
    c.setTransform(unit, 0, 0, unit, -VIEW.x * unit, -VIEW.y * unit);

    for (const side of [1, 2] as const) if (lead[side]) this.marker(lead[side], side, time);

    // Shadows first, so nobody's shadow lies on top of a face.
    c.fillStyle = "rgb(6 30 18 / 0.35)";
    c.beginPath();
    for (const s of sprites) {
      if (s.r <= 0.02) continue;
      const shrink = 1 / (1 + s.z);
      c.moveTo(s.x + s.r * shrink, s.y + s.r * 0.85);
      c.ellipse(s.x, s.y + s.r * 0.85, s.r * shrink, s.r * 0.35 * shrink, 0, 0, Math.PI * 2);
    }
    c.fill();

    // Lower on the leaf is nearer.
    const ordered = [...sprites].sort((a, b) => a.y - b.y);
    for (const s of ordered) this.face(s, time);
    for (const s of ordered) if (s.it) this.carried(s, time);
    this.drawEffects(dt);
    this.drawTags(sprites, dt);
  }

  private face(s: Sprite, time: number) {
    if (s.r <= 0.02) return;
    const c = this.context;
    const y = s.y - s.z;
    if (s.it) {
      // A ring that keeps opening, so the one to run from can be picked out of any crowd.
      const wave = (time * 1.6) % 1;
      c.globalAlpha = 1 - wave;
      c.lineWidth = 0.14;
      c.strokeStyle = PAPER;
      this.outline(s.side, s.x, y, s.r * (1.15 + wave * 0.9));
      c.stroke();
      c.globalAlpha = 1;
    }
    const image = bitmap(s.runner.name, s.side, this.onReady);
    if (image) c.drawImage(image, s.x - s.r, y - s.r, s.r * 2, s.r * 2);
    else {
      c.fillStyle = SIDE_RING[s.side];
      this.outline(s.side, s.x, y, s.r);
      c.fill();
    }
    c.lineWidth = Math.min(0.16, s.r * 0.2);
    c.strokeStyle = SIDE_RING[s.side];
    this.outline(s.side, s.x, y, s.r);
    c.stroke();
  }

  /** Round for the first side, a rounded square for the second: the two are never told apart by colour alone. */
  private outline(side: Side, x: number, y: number, r: number) {
    const c = this.context;
    c.beginPath();
    if (side === 1) c.arc(x, y, r, 0, Math.PI * 2);
    else c.roundRect(x - r, y - r, r * 2, r * 2, r * 0.48);
  }

  /** The betel leaf in the hand of whoever is "it", flying to them when it has just been passed. */
  private carried(s: Sprite, time: number) {
    const passed = Math.min(1, s.itFor / PASS);
    const from = this.lastCatch;
    const x = from.x + (s.x - from.x) * passed;
    const y = from.y + (s.y - s.z - s.r - 0.55 - from.y) * passed - Math.sin(passed * Math.PI) * 2;
    this.smallLeaf(x, y, Math.max(1.1, s.r * 1.6), Math.sin(time * 9) * 0.22, "#cfe08a", INK);
  }

  private smallLeaf(x: number, y: number, size: number, turn: number, fill: string, edge?: string) {
    const c = this.context;
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    // The artwork is 15 units wide and centred on (12, 12).
    c.scale(size / 15, size / 15);
    c.translate(-12, -12);
    c.fillStyle = fill;
    c.fill(this.leaf);
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = 1.4;
      c.lineCap = "round";
      c.stroke(this.leaf);
      c.stroke(this.stem);
    }
    c.restore();
  }

  /** Where a side is being led to, in that side's own shape. */
  private marker(at: Point, side: Side, time: number) {
    const c = this.context;
    c.lineWidth = 0.16;
    c.strokeStyle = SIDE_RING[side];
    c.setLineDash([0.45, 0.3]);
    c.lineDashOffset = -time * 2;
    this.outline(side, at.x, at.y, 1.15);
    c.stroke();
    c.setLineDash([]);
  }

  private drawEffects(dt: number) {
    const c = this.context;
    for (const e of this.effects) {
      e.age += dt;
      e.x += (e.vx + (e.kind === "fall" ? Math.sin(e.age * 3 + e.spin) * 1.2 : 0)) * dt;
      e.y += e.vy * dt;
      c.globalAlpha = Math.max(0, Math.min(1, (e.life - e.age) * 2.5));
      this.smallLeaf(e.x, e.y, e.size, e.spin + e.age * (e.kind === "fall" ? 2 : 6), e.colour);
    }
    c.globalAlpha = 1;
    this.effects = this.effects.filter((e) => e.age < e.life && e.y < VIEW.y + VIEW.height + 1);
  }

  private drawTags(sprites: readonly Sprite[], dt: number) {
    if (this.tags.length === 0) return;
    const c = this.context;
    // Names are set in screen pixels so they stay readable whatever the size of the leaf.
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.font = '700 13px "Manrope Variable", system-ui, sans-serif';
    c.textBaseline = "middle";
    c.textAlign = "center";
    const width = VIEW.width * this.scale;
    const taken: number[] = [];
    for (const tag of this.tags) {
      tag.age += dt;
      const s = sprites.find((sprite) => sprite.runner.id === tag.key);
      if (!s) continue;
      const half = c.measureText(tag.text).width / 2 + 8;
      const x = Math.min(width - half - 2, Math.max(half + 2, (s.x - VIEW.x) * this.scale));
      let y = (s.y - s.z - s.r - VIEW.y) * this.scale - 14;
      while (taken.some((other) => Math.abs(other - y) < 24)) y -= 24;
      taken.push(y);
      c.globalAlpha = Math.max(0, Math.min(1, (3.2 - tag.age) * 3, tag.age * 6));
      c.fillStyle = PAPER;
      c.beginPath();
      c.roundRect(x - half, y - 11, half * 2, 22, 6);
      c.fill();
      c.fillStyle = INK;
      c.fillText(tag.text, x, y + 1);
    }
    c.globalAlpha = 1;
    this.tags = this.tags.filter((t) => t.age < 3.2);
  }
}
