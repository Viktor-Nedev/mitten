// Small drawing helpers that only ever fill whole stitches, so edges stay crisp.
export const cell = (ctx, x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
export const rect = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

export function ellipse(ctx, cx, cy, rx, ry, c) {
  ctx.fillStyle = c;
  for (let y = Math.ceil(-ry); y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)));
    if (half > 0) ctx.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2 + 1, 1);
  }
}

/** Triangle or trapezoid, `top` and `bottom` are widths. */
export function taper(ctx, cx, y, h, top, bottom, c, odd = false) {
  ctx.fillStyle = c;
  for (let i = 0; i < h; i++) {
    let w = Math.max(1, Math.round(top + ((bottom - top) * i) / Math.max(1, h - 1)));
    if (odd) w |= 1; // keeps pines symmetrical
    ctx.fillRect(Math.round(cx - w / 2), Math.round(y) + i, w, 1);
  }
}

export const rand = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** Vertical blend between yarns, mixed stitch by stitch the way colourwork does it. */
export function blend(ctx, cols, y0, y1, colors) {
  for (let y = y0; y < y1; y++) {
    const p = ((y - y0) / (y1 - y0)) * (colors.length - 1), i = Math.floor(p), f = p - i;
    ctx.fillStyle = colors[i]; ctx.fillRect(0, y, cols, 1);
    ctx.fillStyle = colors[Math.min(i + 1, colors.length - 1)];
    for (let x = 0; x < cols; x++) if (f > BAYER[(y % 4) * 4 + (x % 4)]) ctx.fillRect(x, y, 1, 1);
  }
}

const stamps = new Map();
/** Text as whole stitches, in the hyperlegible face, because numbers have to be read at a glance. */
const FACES = { plain: "800 SZpx 'Atkinson Hyperlegible Next Variable', Verdana, sans-serif", display: "400 SZpx Caprasimo, 'Cooper Black', Georgia, serif" };
function stamp(text, size, face = 'plain') {
  const key = `${text}|${size}|${face}`;
  let s = stamps.get(key);
  if (!s) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    const font = FACES[face].replace('SZ', size);
    g.font = font; c.width = Math.ceil(g.measureText(text).width) + 2; c.height = Math.ceil(size * 1.2);
    g.font = font; g.textBaseline = 'alphabetic'; g.fillText(text, 1, size * 0.95);
    const px = g.getImageData(0, 0, c.width, c.height).data, dots = [];
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 120) dots.push([(i / 4) % c.width, Math.floor(i / 4 / c.width)]);
    s = { dots, width: c.width };
    if (stamps.size > 60) stamps.clear();
    stamps.set(key, s);
  }
  return s;
}
export const letteringWidth = (text, size, face) => stamp(text, size, face).width;
const HEART7 = ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'];
/**
 * A word in the display face, knitted in row by row: `done` counts finished rows and the row in work runs back and forth.
 * An "i" gets a red heart for its dot.
 */
export function wordmark(ctx, text, x, y, size, color, shadow, done) {
  const plain = text.replace('i', 'ı'), s = stamp(plain, size, 'display');
  const on = ([dx, dy]) => dy + (dy % 2 ? s.width - dx : dx) / s.width <= done;
  for (const [k, c] of [[Math.max(1, Math.round(size / 16)), shadow], [0, color]]) {
    ctx.fillStyle = c;
    for (const d of s.dots) if (on(d)) ctx.fillRect(x + d[0] + k, y + d[1] + k, 1, 1);
  }
  const i = text.indexOf('i');
  if (i < 0 || done < size) return;
  const g = document.createElement('canvas').getContext('2d');
  g.font = FACES.display.replace('SZ', size);
  const mid = 1 + g.measureText(plain.slice(0, i)).width + g.measureText('ı').width / 2;
  const art = size > 22 ? HEART7 : HEART, w = art[0].length;
  const low = Math.min(...s.dots.filter(([dx]) => Math.abs(dx - mid) < 2).map(([, dy]) => dy));
  motif(ctx, Math.round(x + mid - w / 2) + 1, y + low - art.length, shadow, art);
  motif(ctx, Math.round(x + mid - w / 2), y + low - art.length - 1, '#e2352a', art);
}
export function lettering(ctx, text, x, y, size, color, align = 'left') {
  const s = stamp(text, size);
  const left = Math.round(align === 'center' ? x - s.width / 2 : align === 'right' ? x - s.width : x);
  ctx.fillStyle = color;
  for (const [dx, dy] of s.dots) ctx.fillRect(left + dx, Math.round(y) + dy, 1, 1);
}
export const forgetLettering = () => stamps.clear();

const FLAKE = ['...#...', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '...#...'];
const HEART = ['.#.#.', '#####', '#####', '.###.', '..#..'];
export function motif(ctx, x, y, c, art = FLAKE) { art.forEach((r, j) => [...r].forEach((ch, i) => ch === '#' && cell(ctx, x + i, y + j, c))); }
export { FLAKE, HEART };
