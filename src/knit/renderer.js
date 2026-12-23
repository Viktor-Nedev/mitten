// Turns a tiny picture into knitting. Each pixel of the source becomes one V-shaped stitch.
// One WebGL context serves every canvas on the page; results are copied to plain 2D canvases.

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
uniform sampler2D uTex; uniform vec2 uGrid, uStitch; uniform vec3 uHand;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
void main(){
  vec2 q = gl_FragCoord.xy / uStitch;
  float col = floor(q.x), fx = fract(q.x);
  float d = abs(fx - .5) * 2.;                 // 0 in the middle of the V, 1 at its edges
  float v = q.y - d * .9 + .45;                // rows bend upwards into a V
  float row = floor(v), fy = fract(v);
  vec2 cell = clamp(vec2(col, row), vec2(0.), uGrid - 1.);
  vec4 yarn = texture2D(uTex, (cell + .5) / uGrid);
  if (yarn.a < .5) { gl_FragColor = vec4(0.); return; }              // no stitch here
  vec3 c = yarn.rgb;
  float side = fx < .5 ? -1. : 1.;
  float a = (d - .5) * 2., b = (fy - .5) * 2.;
  float h = (1. - pow(abs(a), 3.)) * (1. - pow(abs(b), 3.5));       // height of the yarn
  float ply = sin((fy * 1.6 + a * .55 + hash(cell + side) * .3) * 9.4);
  float n = hash(cell + side * 7.);
  c *= mix(.56, 1.07, smoothstep(0., .75, h));
  c *= 1. - side * .045 + b * .06 + ply * .035 + (n - .5) * .07;
  float near = 1. - smoothstep(0., uHand.z, distance((cell + .5) * uStitch, uHand.xy));
  c = mix(c, c * vec3(1.18, 1.02, .82) + vec3(.13, .06, 0.), near * .85);
  gl_FragColor = vec4(c, 1.);
}`;

let shared = null;
function engine() {
  if (shared) return shared;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: false });
  if (!gl) return (shared = { gl: null });
  canvas.addEventListener('webglcontextlost', () => { shared = null; });
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return (shared = { gl: null });
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const u = Object.fromEntries(['uGrid', 'uStitch', 'uHand'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  return (shared = { canvas, gl, u });
}

function knit(source, out, sw, sh, hand) {
  const { canvas, gl, u } = engine();
  const ctx = out.getContext('2d');
  const W = out.width, H = out.height;
  if (!gl) return knitPlain(source, ctx, sw, sh, W, H);
  if (canvas.width < W || canvas.height < H) { canvas.width = Math.max(W, canvas.width); canvas.height = Math.max(H, canvas.height); }
  gl.viewport(0, 0, W, H);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.uniform2f(u.uGrid, source.width, source.height);
  gl.uniform2f(u.uStitch, sw, sh);
  gl.uniform3f(u.uHand, hand ? hand.x : -9999, hand ? H - hand.y : -9999, hand ? hand.r : 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(canvas, 0, canvas.height - H, W, H, 0, 0, W, H);
}

/** Without WebGL: the same stitches as simple shapes. */
function knitPlain(source, ctx, sw, sh, W, H) {
  const { width: cols, height: rows } = source;
  const px = source.getContext('2d').getImageData(0, 0, cols, rows).data;
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = 'round'; ctx.lineWidth = sw * 0.42;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = (y * cols + x) * 4, X = x * sw, Y = y * sh;
    if (px[i + 3] < 128) continue;
    ctx.strokeStyle = `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`;
    ctx.beginPath(); ctx.moveTo(X + sw * 0.2, Y + sh * 0.1); ctx.lineTo(X + sw * 0.42, Y + sh * 0.9);
    ctx.moveTo(X + sw * 0.8, Y + sh * 0.1); ctx.lineTo(X + sw * 0.58, Y + sh * 0.9); ctx.stroke();
  }
}

const surfaces = new Set();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let paused = false;
export const isStill = () => paused || calm.matches;
export function setPaused(v) { paused = v; }

/**
 * A knitted canvas.
 * paint(grid) draws one frame on a Grid; `cols` fixes the stitch count, otherwise `stitch` sets their size in CSS px.
 */
export class Surface {
  constructor(canvas, { paint, stitch = 10, cols, rows, animated = false, touch = false }) {
    Object.assign(this, { canvas, paint, stitch, fixedCols: cols, fixedRows: rows, animated, visible: true, hand: null, frame: 0, dirty: true });
    this.src = document.createElement('canvas');
    this.onSize = new ResizeObserver(() => { this.dirty = true; });
    this.onSize.observe(canvas);
    this.onView = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; });
    this.onView.observe(canvas);
    if (touch) {
      const target = canvas.parentElement;
      target.addEventListener('pointermove', (e) => {
        const b = canvas.getBoundingClientRect(), k = canvas.width / b.width;
        this.hand = { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k, r: 110 * k }; this.dirty = true;
      });
      target.addEventListener('pointerleave', () => { this.hand = null; this.dirty = true; });
    }
    surfaces.add(this); start();
  }
  destroy() { surfaces.delete(this); this.onSize.disconnect(); this.onView.disconnect(); }
  redraw() { this.dirty = true; }
  draw() {
    const { canvas, src } = this;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const cols = this.fixedCols ?? Math.ceil(w / this.stitch);
    const sw = W / cols;
    const rows = this.fixedRows ?? Math.ceil(H / (sw * 0.86));
    if (src.width !== cols || src.height !== rows) { src.width = cols; src.height = rows; }
    src.getContext('2d').clearRect(0, 0, cols, rows);
    this.paint({ ctx: src.getContext('2d', { willReadFrequently: false }), cols, rows, frame: this.frame, still: isStill() });
    knit(src, canvas, sw, H / rows, this.hand);
    this.dirty = false;
  }
}

let running = false, last = 0;
function start() {
  if (running) return;
  running = true;
  requestAnimationFrame(function tick(now) {
    if (!surfaces.size) { running = false; return; }
    requestAnimationFrame(tick);
    const step = now - last > 125;             // the wool moves at 8 frames a second, like stop motion
    if (step) last = now;
    for (const s of surfaces) {
      if (!s.canvas.isConnected) { s.destroy(); continue; }
      const move = step && s.animated && s.visible && !isStill();
      if (move) s.frame++;
      if (move || (s.dirty && s.visible)) s.draw();
    }
  });
}
