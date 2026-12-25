/*
 * The couple, with the veil moving in the wind. The picture is one sheet bent by the graphics card: the lace bends
 * smoothly. Cut into one-pixel strips, each resampled at its own height, it shimmered.
 */

/** The share of the picture's width, from the left, that is veil. */
const VEIL = 0.235;
/** Columns of the mesh across the veil: enough that the wave shows no corners. */
const COLUMNS = 64;

const VERTEX = `
attribute vec2 at;
uniform float time;
uniform float wind;
varying vec2 uv;
void main() {
  float e = max(0.0, 1.0 - at.x / ${VEIL});
  float dy = wind * 0.011 * pow(e, 1.3) * (sin(time * 3.1 + e * 5.0) + 0.45 * sin(time * 5.3 + e * 9.0));
  uv = at;
  gl_Position = vec4(at.x * 2.0 - 1.0, 1.0 - 2.0 * (at.y + dy), 0.0, 1.0);
}`;
const FRAGMENT = `
precision mediump float;
uniform sampler2D picture;
varying vec2 uv;
void main() {
  gl_FragColor = texture2D(picture, uv);
}`;

/** Draws `image` to fill `canvas` and returns the frame: `wind` 0 is the picture at rest. */
export function veil(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  // The buffer is kept so that the PDF maker can read the card back.
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) {
    // Without it the couple stand still.
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    return () => {};
  }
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
  gl.useProgram(program);

  // A strip from left to right: top and bottom of every veil column, then the far edge for the rest of the couple.
  const corners: number[] = [];
  for (let i = 0; i <= COLUMNS; i++) corners.push((VEIL * i) / COLUMNS, 0, (VEIL * i) / COLUMNS, 1);
  corners.push(1, 0, 1, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

  // Smaller copies of the picture, so that lace shown smaller than it was painted does not sparkle.
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const time = gl.getUniformLocation(program, "time");
  const wind = gl.getUniformLocation(program, "wind");
  gl.viewport(0, 0, canvas.width, canvas.height);
  return (t: number, strength: number) => {
    gl.uniform1f(time, t);
    gl.uniform1f(wind, strength);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, corners.length / 2);
  };
}
