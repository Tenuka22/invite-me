/*
 * A ribbon is thousands of tiny flat quads. Filled one at a time on a 2D canvas they cost most of a frame; here they are
 * gathered and drawn by the graphics card in one call, in the same order and colours, then laid onto the card's canvas.
 * Without WebGL they are filled one by one, as before.
 */

/** x, y, red, green, blue per corner; two triangles to a quad. */
const FLOATS_PER_QUAD = 30;

const VERTEX = `
attribute vec2 p;
attribute vec3 c;
uniform vec4 area;
varying vec3 colour;
void main() {
  colour = c;
  vec2 at = (p - area.xy) / area.zw * 2.0 - 1.0;
  gl_Position = vec4(at.x, -at.y, 0.0, 1.0);
}`;
const FRAGMENT = `
precision mediump float;
varying vec3 colour;
void main() {
  gl_FragColor = vec4(colour, 1.0);
}`;

type Painter = { canvas: HTMLCanvasElement; gl: WebGLRenderingContext; area: WebGLUniformLocation };

/** One painter for every card on the page: browsers allow only a few WebGL contexts. */
let painter: Painter | null | undefined;

function createPainter(): Painter | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  const p = gl.getAttribLocation(program, "p");
  const c = gl.getAttribLocation(program, "c");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(c);
  gl.vertexAttribPointer(c, 3, gl.FLOAT, false, 20, 8);
  gl.enable(gl.SCISSOR_TEST);
  // A phone drops the context of a page left in the background; the next draw makes a new one.
  canvas.addEventListener("webglcontextlost", () => (painter = undefined));
  return { canvas, gl, area: gl.getUniformLocation(program, "area")! };
}

let data = new Float32Array(FLOATS_PER_QUAD * 4096);
/** What is gathered and not drawn yet, and the part of the canvas it covers. */
let used = 0;
let left = Infinity;
let top = Infinity;
let right = -Infinity;
let bottom = -Infinity;
let gathering = false;

/**
 * Draws all the ribbons `draw` makes on `g` in one go. Copied from the painter one after another, the parts of a bow could
 * come out as each other's: a browser may put off the copying until the painter holds a later one.
 */
export function together(g: CanvasRenderingContext2D, draw: () => void) {
  gathering = true;
  draw();
  gathering = false;
  if (painter) flush(g, painter);
}

function flush(g: CanvasRenderingContext2D, { canvas, gl, area }: Painter) {
  // Only the part of the card the ribbon covers is drawn and copied.
  const x = Math.max(0, Math.floor(left) - 1);
  const y = Math.max(0, Math.floor(top) - 1);
  const w = Math.min(g.canvas.width, Math.ceil(right) + 1) - x;
  const h = Math.min(g.canvas.height, Math.ceil(bottom) + 1) - y;
  const count = used;
  used = 0;
  left = top = Infinity;
  right = bottom = -Infinity;
  if (!count || !(w > 0) || !(h > 0)) return;
  // Resizing reallocates the drawing buffer, so it only ever grows.
  if (canvas.width < w) canvas.width = w;
  if (canvas.height < h) canvas.height = h;
  // The area sits at the top left of the painter's canvas, where `drawImage` reads it from.
  gl.viewport(0, canvas.height - h, w, h);
  gl.scissor(0, canvas.height - h, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform4f(area, x, y, w, h);
  gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count), gl.STREAM_DRAW);
  gl.drawArrays(gl.TRIANGLES, 0, count / 5);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(canvas, 0, 0, w, h, x, y, w, h);
  g.restore();
}

/**
 * Gathers quads in `g`'s own units and draws them all on `end`, under `g`'s transform, alpha and compositing. Corners go
 * round the quad; colour channels are 0 to 255.
 */
export function quads(g: CanvasRenderingContext2D) {
  if (painter === undefined) painter = createPainter();
  const gpu = painter;
  if (!gpu) {
    return {
      add(
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        x3: number,
        y3: number,
        x4: number,
        y4: number,
        r: number,
        gr: number,
        b: number,
      ) {
        g.fillStyle = `rgb(${r},${gr},${b})`;
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.lineTo(x3, y3);
        g.lineTo(x4, y4);
        g.fill();
      },
      end() {},
    };
  }

  const m = g.getTransform();
  const corner = (x: number, y: number, r: number, gr: number, b: number) => {
    const px = m.a * x + m.c * y + m.e;
    const py = m.b * x + m.d * y + m.f;
    if (px < left) left = px;
    if (px > right) right = px;
    if (py < top) top = py;
    if (py > bottom) bottom = py;
    data[used++] = px;
    data[used++] = py;
    data[used++] = r;
    data[used++] = gr;
    data[used++] = b;
  };

  return {
    add(
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      x3: number,
      y3: number,
      x4: number,
      y4: number,
      r: number,
      gr: number,
      b: number,
    ) {
      if (used + FLOATS_PER_QUAD > data.length) {
        const bigger = new Float32Array(data.length * 2);
        bigger.set(data);
        data = bigger;
      }
      const red = r / 255;
      const green = gr / 255;
      const blue = b / 255;
      corner(x1, y1, red, green, blue);
      corner(x2, y2, red, green, blue);
      corner(x3, y3, red, green, blue);
      corner(x1, y1, red, green, blue);
      corner(x3, y3, red, green, blue);
      corner(x4, y4, red, green, blue);
    },
    end() {
      if (!gathering) flush(g, gpu);
    },
  };
}
