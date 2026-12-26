import { encode } from "uqr";

import leaf from "./leaves-side.webp";
import lilyTilt from "./lily-tilt.webp";
import lilyTop from "./lily-top.webp";
import peonyTilt from "./peony-tilt.webp";
import peonyTop from "./peony-top.webp";
import roseTilt from "./rose-tilt.webp";
import roseTop from "./rose-top.webp";
import { type Blossom, type QrTheme, mix } from "./theme";
import vase from "./vase-side.webp";

/**
 * A vase of flowers that lets go of them, and they come down as a code to scan. The idea and the flowers are Ann
 * Nguyen's Bloom QR (see CREDITS.md); here they are pictures on a flat canvas, so nothing heavy has to load.
 * Everything is drawn in a square of 1000 by 1000.
 */

export const SIDE = 1000;
/** Empty space cameras need round a code, in squares. */
const QUIET = 4;
/** Flowers that fly. The squares they don't reach come up by themselves. */
const MOST_FLOWERS = 220;
const LEAVES = 22;
/** The flowers one sees in the vase. The others wait behind them. */
const SHOWN = 27;
/** Seconds: the bouquet stands, then the flowers leave it one after the other. */
const STANDS = 0.9;
const SETS_OFF = 0.85;
const FLIES = 1.15;
export const LASTS = STANDS + SETS_OFF + FLIES + 0.35;
/** The blossom in the middle covers this many squares each way. The code can spare them. */
const MIDDLE = 3.3;

const PICTURES: Record<Blossom, [tilt: string, top: string]> = { rose: [roseTilt, roseTop], lily: [lilyTilt, lilyTop], peony: [peonyTilt, peonyTop] };

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("A picture of the bouquet didn't load."));
    image.src = src;
  });

/** The same picture in another colour: its light and shade are kept, and carry the new one. */
function tinted(image: HTMLImageElement, colour: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const paint = canvas.getContext("2d")!;
  paint.drawImage(image, 0, 0);
  const picture = paint.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = picture;
  const shade = (i: number) => 0.3 * data[i]! + 0.59 * data[i + 1]! + 0.11 * data[i + 2]!;
  let [sum, count] = [0, 0];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 128) [sum, count] = [sum + shade(i), count + 1];
  const middle = sum / Math.max(1, count);
  const to = [1, 3, 5].map((at) => Number.parseInt(colour.slice(at, at + 2), 16));
  for (let i = 0; i < data.length; i += 4) {
    const s = shade(i) / middle;
    // Below its middle shade it goes towards black, above towards white, so pale and dark colours both keep their petals.
    for (let c = 0; c < 3; c++) data[i + c] = s < 1 ? to[c]! * (0.25 + 0.75 * s) : to[c]! + (255 - to[c]!) * Math.min(0.85, (s - 1) * 1.1);
  }
  paint.putImageData(picture, 0, 0);
  return canvas;
}

/** With a soft shadow round it, so that flowers of one colour stay apart where they overlap. */
function shaded(flower: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = flower.width + 24;
  canvas.height = flower.height + 24;
  const paint = canvas.getContext("2d")!;
  paint.shadowColor = "rgb(20 8 12 / 0.55)";
  paint.shadowBlur = 12;
  paint.shadowOffsetY = 3;
  paint.drawImage(flower, 12, 12);
  return canvas;
}

export type Art = { flowers: HTMLCanvasElement[]; top: HTMLCanvasElement; leaf: HTMLImageElement; vase: HTMLCanvasElement };
export async function loadArt({ blossom, petal, pale, palest, ink }: QrTheme): Promise<Art> {
  const [tilt, top, leaves, pot] = await Promise.all([...PICTURES[blossom], leaf, vase].map(load));
  return { flowers: [petal, pale, palest].map((colour) => shaded(tinted(tilt!, colour))), top: tinted(top!, pale), leaf: leaves!, vase: tinted(pot!, mix(ink, "#ffffff", 0.45)) };
}

type Square = { x: number; y: number };
export type Code = { size: number; cell: number; squares: Square[]; flying: number[] };

/** Always the same scatter, so a drawing never jumps between two frames. */
const scatter = (i: number) => {
  const n = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return n - Math.floor(n);
};

export function codeOf(link: string): Code {
  // A seventh of it may be covered. The blossom in the middle takes a fiftieth, and the squares stay large.
  const { data, size } = encode(link, { border: 0, ecc: "M" });
  const eye = (x: number, y: number) => (x < 7 && (y < 7 || y >= size - 7)) || (x >= size - 7 && y < 7);
  const middle = (size - 1) / 2;
  const squares = data.flatMap((row, y) => row.flatMap((dark, x) => (dark && !eye(x, y) && Math.hypot(x - middle, y - middle) > MIDDLE + 0.4 ? [{ x, y }] : [])));
  const every = Math.max(1, squares.length / MOST_FLOWERS);
  return { size, cell: SIDE / (size + 2 * QUIET), squares, flying: Array.from({ length: Math.floor(squares.length / every) }, (_, i) => Math.floor(i * every)) };
}

/** Where the flowers in sight stand, within a round of 1. */
const SEATS = Array.from({ length: SHOWN }, (_, i) => {
  const out = Math.sqrt((i + 0.5) / SHOWN);
  return { x: Math.cos(i * 2.399963) * out, y: Math.sin(i * 2.399963) * out };
}).sort((a, b) => a.y - b.y);

const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

function eyes(paint: CanvasRenderingContext2D, { size, cell }: Code, theme: QrTheme, share: number) {
  for (const [x, y] of [[0, 0], [size - 7, 0], [0, size - 7]] as const) {
    paint.save();
    paint.translate((QUIET + x + 3.5) * cell, (QUIET + y + 3.5) * cell);
    paint.scale(cell * share, cell * share);
    paint.strokeStyle = theme.ink;
    paint.lineWidth = 1;
    paint.beginPath();
    paint.roundRect(-3, -3, 6, 6, 1.6);
    paint.stroke();
    paint.fillStyle = theme.eye;
    paint.beginPath();
    paint.roundRect(-1.5, -1.5, 3, 3, 0.9);
    paint.fill();
    paint.restore();
  }
}

function blossom(paint: CanvasRenderingContext2D, { size, cell }: Code, art: Art, share: number) {
  const wide = 2 * MIDDLE * cell * share;
  const middle = (QUIET + size / 2) * cell;
  paint.drawImage(art.top, middle - wide / 2, middle - wide / 2, wide, wide * (art.top.height / art.top.width));
}

/** The finished code. */
export function drawCode(paint: CanvasRenderingContext2D, code: Code, art: Art, theme: QrTheme) {
  paint.fillStyle = theme.paper;
  paint.fillRect(0, 0, SIDE, SIDE);
  paint.fillStyle = theme.ink;
  paint.beginPath();
  for (const { x, y } of code.squares) paint.roundRect((QUIET + x + 0.02) * code.cell, (QUIET + y + 0.02) * code.cell, code.cell * 0.96, code.cell * 0.96, code.cell * 0.28);
  paint.fill();
  eyes(paint, code, theme, 1);
  blossom(paint, code, art, 1);
}

/** The bouquet `at` this many seconds after it came up. From `LASTS` on it is the finished code. */
export function drawBouquet(paint: CanvasRenderingContext2D, code: Code, art: Art, theme: QrTheme, at: number) {
  if (at >= LASTS) return drawCode(paint, code, art, theme);
  paint.fillStyle = theme.paper;
  paint.fillRect(0, 0, SIDE, SIDE);
  const come = ease(at / 0.45);
  const leave = ease((at - STANDS) / 0.9);
  const sway = Math.sin(at * 2.6) * 0.02 * (1 - leave);
  const [cx, cy, mouth] = [500, 345, 610];

  // The code comes up from the middle outwards, ahead of nothing: a square with a flower waits for it.
  const carried = new Set(code.flying);
  const far = code.size * 0.7;
  paint.fillStyle = theme.ink;
  for (const [i, { x, y }] of code.squares.entries()) {
    if (carried.has(i)) continue;
    const share = ease((at - STANDS - 0.75 - (Math.hypot(x - code.size / 2, y - code.size / 2) / far) * SETS_OFF) / 0.5);
    if (share <= 0) continue;
    const wide = code.cell * 0.96 * share;
    paint.beginPath();
    paint.roundRect((QUIET + x + 0.5) * code.cell - wide / 2, (QUIET + y + 0.5) * code.cell - wide / 2, wide, wide, wide * 0.29);
    paint.fill();
  }
  eyes(paint, code, theme, ease((at - STANDS - 0.9) / 0.6));

  const stem = (draw: () => void, fade: number, turn: number) => {
    if (fade <= 0) return;
    paint.save();
    paint.globalAlpha = fade;
    paint.translate(cx, mouth);
    paint.rotate(turn);
    paint.scale(come, come);
    draw();
    paint.restore();
  };
  for (let i = 0; i < LEAVES; i++) {
    const turn = ((i / (LEAVES - 1)) * 2 - 1) * 1.45;
    const high = (300 + 90 * scatter(i)) * (1 - 0.35 * leave);
    stem(() => paint.drawImage(art.leaf, -high * 0.32, -high, high * 0.64, high), 1 - leave, turn + sway * (1 + scatter(i + 40)));
  }
  stem(() => paint.drawImage(art.vase, -98, -28 + 120 * leave, 196, 349), 1 - ease((at - STANDS - 0.35) / 0.6), 0);

  // The ones behind first, then those in sight, from the back of the vase to the front.
  const hidden = Math.max(0, code.flying.length - SHOWN);
  for (const [n, i] of code.flying.entries()) {
    const spot = code.squares[i]!;
    const shown = n >= hidden;
    const seat = shown ? SEATS[n - hidden]! : { x: Math.cos(n * 2.4) * Math.sqrt(scatter(n)) * 0.7, y: Math.sin(n * 2.4) * Math.sqrt(scatter(n)) * 0.7 };
    const [fx, fy] = [cx + seat.x * 268 + sway * 500, cy + 25 + seat.y * 212];
    const [tx, ty] = [(QUIET + spot.x + 0.5) * code.cell, (QUIET + spot.y + 0.5) * code.cell];
    const p = ease((at - STANDS - (Math.hypot(tx - 500, ty - 500) / 700) * SETS_OFF) / FLIES);
    if (!shown && p <= 0) continue;
    const wide = (shown ? 158 + 34 * scatter(n + 7) : 96) * come * (1 - p) + code.cell * 1.25 * p;
    const [x, y] = [fx + (tx - fx) * p, fy + (ty - fy) * p - Math.sin(Math.PI * p) * (60 + 90 * scatter(n))];
    const landed = ease((p - 0.86) / 0.14);
    if (landed > 0) {
      const square = code.cell * 0.96 * landed;
      paint.beginPath();
      paint.roundRect(tx - square / 2, ty - square / 2, square, square, square * 0.29);
      paint.fill();
    }
    if (landed < 1) {
      const picture = art.flowers[n % 3]!;
      paint.save();
      paint.globalAlpha = 1 - landed;
      paint.translate(cx + (x - cx) * (at < STANDS ? come : 1), y + (1 - come) * 160);
      paint.rotate((scatter(n + 3) - 0.5) * 0.9 + p * 2.4 * (scatter(n) - 0.5));
      paint.drawImage(picture, -wide / 2, (-wide / 2) * (picture.height / picture.width), wide, wide * (picture.height / picture.width));
      paint.restore();
    }
  }
  const open = ease((at - LASTS + 0.75) / 0.6);
  if (open > 0) blossom(paint, code, art, open);
}
