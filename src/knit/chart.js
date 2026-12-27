import { cell, ellipse, FLAKE, HEART, motif, rand, rect, taper } from './draw.js';

const WOOL = '#fbfcff', INK = '#221a38', RED = '#d1322b';
const LEVEL = [['#2a9a83', '#1f7a6a'], ['#4d83e0', '#2f6ad0'], ['#dd7a1c', '#b35400'], ['#d43a5c', '#a81f3a']];

/** Hills through the next hours: height is how warm it feels, colour is how careful to be. */
export const HOURS = { rows: 36, each: 8 };
export const paintHours = (list) => ({ ctx, cols, rows, frame, still }) => {
  const f = still ? 0 : frame, w = HOURS.each, lo = Math.min(...list.map((h) => h.feels)), span = Math.max(6, Math.max(...list.map((h) => h.feels)) - lo);
  const top = (i) => rows - 17 - ((list[Math.max(0, Math.min(list.length - 1, i))].feels - lo) / span) * 12;
  list.forEach((h, i) => {
    const day = h.light, near = list[i + 1] && list[i + 1].light !== day;
    rect(ctx, i * w, 0, w, rows, day ? '#8fc1ee' : '#1d2465');
    if (near) for (let y = 0; y < rows; y++) for (let x = 4; x < w; x++) if (rand(x * 7 + y * 13 + i) < (x - 3) / 5) cell(ctx, i * w + x, y, day ? '#5a63b4' : '#d98aa8');
    if (!day) { cell(ctx, i * w + rand(i) * 7, 2 + rand(i + 5) * 9, '#ffe9a8'); cell(ctx, i * w + rand(i + 9) * 7, 3 + rand(i + 3) * 9, '#8f9ae0'); }
  });
  for (let x = 0; x < cols; x++) {
    const p = (x + 0.5) / w - 0.5, i = Math.floor(p), t = p - i, s = t * t * (3 - 2 * t);
    const y = Math.round(top(i) * (1 - s) + top(i + 1) * s), h = list[Math.min(list.length - 1, Math.floor(x / w))], [a, b] = LEVEL[h.level];
    rect(ctx, x, y, 1, rows, a); rect(ctx, x, y, 1, 2, WOOL); if (x % 3 === 0) cell(ctx, x, y + 2, WOOL);
    for (let k = y + 5; k < rows; k += 4) if ((x + (k >> 2)) % 4 < 2) cell(ctx, x, k, b);
    if (x % w === 0 && x) for (let k = y + 3; k < rows; k += 2) cell(ctx, x, k, b);
  }
  list.forEach((h, i) => {
    const x = i * w, n = h.kind === 'dry' ? 0 : 3;
    for (let k = 0; k < n; k++) { const y = (rand(i * 5 + k) * 20 + f * (h.kind === 'snow' ? 0.35 : 0.9)) % 20; rect(ctx, x + 1 + rand(k + i * 3) * 6, y, 1, h.kind === 'snow' ? 1 : 2, h.kind === 'snow' ? WOOL : '#cfe3f8'); }
  });
};

/** Small weather pictures, 13 by 12 like the garments. */
export const SKY_ICON = { cols: 13, rows: 12 };
export const paintSky = (kind) => ({ ctx, frame, still }) => {
  const f = still ? 0 : frame;
  if (kind === 'sun') { ellipse(ctx, 6, 5, 3, 3, '#f6b32e'); for (const [x, y] of [[6, 0], [6, 11], [0, 5], [12, 5], [2, 1], [10, 1], [2, 9], [10, 9]]) cell(ctx, x, y, '#ffcf5c'); return; }
  const dark = kind === 'storm' || kind === 'ice' || kind === 'rain' ? '#a3b3da' : WOOL, y = kind === 'cloud' ? 2 : 0;
  ellipse(ctx, 6, y + 4, 5, 2.4, dark); ellipse(ctx, 5, y + 2, 3, 2.6, dark); ellipse(ctx, 9, y + 3, 2, 2, dark); rect(ctx, 2, y + 6, 10, 1, '#8ea3d2');
  if (kind === 'snow') for (let i = 0; i < 5; i++) cell(ctx, 2 + i * 2, 8 + ((i * 2 + Math.floor(f / 5)) % 4), WOOL);
  if (kind === 'rain' || kind === 'ice') for (let i = 0; i < 4; i++) rect(ctx, 3 + i * 2, 7 + ((i + Math.floor(f / 3)) % 3), 1, 2, kind === 'ice' ? WOOL : '#2f62c4');
  if (kind === 'storm') { rect(ctx, 7, 7, 2, 2, '#f6b32e'); rect(ctx, 5, 8, 3, 1, '#f6b32e'); rect(ctx, 5, 9, 2, 2, '#f6b32e'); }
};

/** Today as a mitten with a face. It wakes up with energy, sparks when hands tingle and gets snowed on when the cold hurt. */
export const PATCH = { cols: 48, rows: 52 };
const GROUND = ['#26306f', '#4b4fa6', '#2f6ad0', '#1f7a6a'];
export const paintPatch = (get) => ({ ctx, frame, still }) => {
  const { energy, tingle, sense, tempC, warn } = get(), f = still ? 1 : frame, g = energy == null ? '#6a4590' : GROUND[energy];
  rect(ctx, 0, 0, 48, 52, '#a81f3a'); for (let y = 0; y < 52; y++) for (let x = 0; x < 48; x++) if ((x + y) % 2 && (x < 3 || x > 44 || y < 3 || y > 48)) cell(ctx, x, y, WOOL);
  rect(ctx, 3, 3, 42, 46, g);
  const bob = (energy ?? 1) > 0 && Math.sin(f * (0.06 + (energy ?? 1) * 0.05)) > 0.3 ? 1 : 0, sag = energy === 0 ? 2 : 0, y = 9 + bob + sag;
  ellipse(ctx, 23, y + 9, 10, 9, RED); rect(ctx, 13, y + 9, 21, 15, RED); rect(ctx, 32, y + 9, 2, 15, '#a3221f');
  ellipse(ctx, 37, y + 13, 3.4, 4, RED); rect(ctx, 33, y + 14, 5, 7, RED);
  rect(ctx, 12, y + 24, 23, 7, WOOL); for (let x = 12; x < 35; x += 2) rect(ctx, x, y + 24, 1, 7, '#c9d1ea');
  // face
  const shut = energy === 0 || f % 40 === 0, ey = y + 9;
  for (const x of [18, 26]) { if (shut) rect(ctx, x, ey + 2, 3, 1, INK); else { rect(ctx, x, ey, 2, 3, INK); if (energy === 1) rect(ctx, x, ey, 2, 1, RED); cell(ctx, x, ey + (energy === 1 ? 1 : 0), WOOL); } }
  rect(ctx, 16, ey + 4, 2, 1, '#ff8d7d'); rect(ctx, 28, ey + 4, 2, 1, '#ff8d7d');
  const m = ey + 6; if (energy === 3 || energy == null) { rect(ctx, 21, m, 5, 1, INK); cell(ctx, 20, m - 1, INK); cell(ctx, 26, m - 1, INK); } else rect(ctx, 21, m, energy === 0 ? 3 : 5, 1, INK);
  if (energy === 0) { const k = Math.floor(f / 6) % 3; for (let i = 0; i <= k; i++) { rect(ctx, 34 + i * 3, 12 - i * 3, 3, 1, WOOL); cell(ctx, 35 + i * 3, 13 - i * 3, WOOL); rect(ctx, 34 + i * 3, 14 - i * 3, 3, 1, WOOL); } }
  // tingling: sparks around the fingertips
  const spots = [[11, 9], [35, 8], [23, 5], [8, 17], [40, 20], [16, 5], [31, 5], [8, 25]];
  for (let i = 0; i < (tingle ?? 0) * 2 + ((tingle ?? 0) > 2 ? 2 : 0); i++) { const [x, sy] = spots[i], on = still || (f + i * 3) % 8 < 5; if (on) { cell(ctx, x, sy, '#ffd45e'); cell(ctx, x + 1, sy + 1, '#ffd45e'); cell(ctx, x, sy + 2, '#ffd45e'); } }
  // cold: flakes along the bottom
  for (let i = 0; i < (sense ?? 0); i++) motif(ctx, 24 - (sense * 10) / 2 + i * 10 + 1, 41, WOOL, FLAKE);
  if (sense === 0) motif(ctx, 21, 42, '#ff9aa8', HEART);
  if (tempC != null) { rect(ctx, 5, 26, 3, 16, WOOL); ellipse(ctx, 6, 43, 2, 2, WOOL); const h = Math.max(2, Math.min(14, Math.round((tempC - 35) * 3.4))); rect(ctx, 6, 42 - h, 1, h, warn ? '#ff3b2f' : '#2f9a7f'); cell(ctx, 6, 43, warn ? '#ff3b2f' : '#2f9a7f'); }
};

/** The diary laid out by day of the cycle, one sewn square for each thing noted. Bare squares were never filled in. */
export const QUILT = { cell: 9, rows: 27 };
const INKS = { energy: ['#26306f', '#5b7cd0', '#8fc1ee', '#ffd45e'], tingle: ['#cfe9df', '#f6cf73', '#e88a2c', '#c2283f'], sense: ['#cfe9df', '#a9cdf2', '#4d83e0', '#26306f'] };
export const paintQuilt = (cells) => ({ ctx, cols, rows }) => {
  rect(ctx, 0, 0, cols, rows, '#efe3c8');
  cells.forEach((c, i) => ['energy', 'tingle', 'sense'].forEach((k, r) => {
    const x = i * 9, y = r * 9, v = c[k];
    if (v == null) { for (let a = 2; a < 8; a += 2) { cell(ctx, x + a, y + 1, '#cdb98a'); cell(ctx, x + a, y + 7, '#cdb98a'); cell(ctx, x + 1, y + a, '#cdb98a'); cell(ctx, x + 7, y + a, '#cdb98a'); } return; }
    rect(ctx, x + 1, y + 1, 7, 7, INKS[k][v]);
    const dark = k === 'energy' ? v > 1 : k === 'tingle' ? v < 2 : v < 2, ink = dark ? INK : WOOL;
    if (k === 'energy') for (let n = 0; n <= v; n++) rect(ctx, x + 1.6 + n * 1.5, y + 6 - n, 1, n + 1, ink);
    if (k === 'tingle') for (let n = 0; n < v; n++) { cell(ctx, x + 2 + n * 2, y + 3, ink); cell(ctx, x + 3 + n * 2, y + 4, ink); cell(ctx, x + 2 + n * 2, y + 5, ink); }
    if (k === 'sense') for (let n = 0; n < v; n++) rect(ctx, x + 2 + n * 2, y + 4, 1, 1, ink);
    if (v === 0 && k !== 'energy') { cell(ctx, x + 4, y + 4, ink); }
  }));
};

/** Out and back: a small walker, a signpost where it is time to turn, and a lit house. */
export const paintTrip = (get) => ({ ctx, cols, rows, frame, still }) => {
  const f = still ? 0 : frame, p = get(), ground = rows - 13;
  const y = (x) => Math.round(ground + Math.sin(x * 0.07) * 1.6 + Math.sin(x * 0.19) * 0.7);
  for (let i = 0; i < cols / 3; i++) cell(ctx, rand(i) * cols, rand(i + 60) * ground * 0.8, i % 3 ? '#ffe9a8' : '#8f9ae0');
  for (let x = 0; x < cols; x++) rect(ctx, x, ground - 9 - Math.sin(x * 0.05 + 1) * 4, 1, rows, '#33418d');
  const pine = (x, h) => { const b = y(x) + 2; for (let t = 0; t < 3; t++) { taper(ctx, x + 0.5, b - h + t * h * 0.28, h * 0.44, 1, h * (0.34 + t * 0.16), t % 2 ? '#1a5550' : '#1f6a60', true); rect(ctx, x - 1, b - h + t * h * 0.28 + 1, 2, 1, WOOL); } };
  for (let i = 0; i < cols / 13; i++) pine(Math.round(32 + rand(i + 3) * (cols - 34)), 9 + rand(i + 20) * 6);
  for (let x = 0; x < cols; x++) { rect(ctx, x, y(x), 1, rows, '#d9e2fb'); if (rand(x) > 0.5) rect(ctx, x, y(x) + 6 + rand(x + 9) * 6, 2, 1, '#aab8e6'); }
  // house
  const hy = y(12) + 1; rect(ctx, 4, hy - 12, 18, 12, '#b23a2e'); for (let i = 2; i < 12; i += 3) rect(ctx, 4, hy - 12 + i, 18, 1, '#98301f'); taper(ctx, 13, hy - 20, 8, 5, 24, WOOL);
  for (const wx of [6, 16]) rect(ctx, wx, hy - 9, 4, 4, f % 18 < 2 ? '#ffd27a' : '#ffc14a'); rect(ctx, 11, hy - 8, 4, 8, '#4a2a3f');
  for (let i = 0; i < 4; i++) { const t = (f * 0.3 + i * 4) % 14; ellipse(ctx, 18 + t * 0.4, hy - 21 - t, 0.8 + t * 0.08, 0.8, '#aab8e6'); }
  // path and signpost
  const x0 = 20, x1 = cols - 12; for (let x = x0; x < x1; x += 3) cell(ctx, x, y(x) + 4, '#7f90d0');
  const sy = y(x1); rect(ctx, x1, sy - 11, 1, 13, '#7b3f2c'); rect(ctx, x1 - 9, sy - 12, 9, 4, '#f6b32e'); cell(ctx, x1 - 10, sy - 11, '#f6b32e'); cell(ctx, x1 - 10, sy - 10, '#f6b32e'); rect(ctx, x1 - 7, sy - 10, 5, 1, INK);
  if (!p) return;
  const back = p.progress >= 0.5, k = back ? 2 - p.progress * 2 : p.progress * 2, wx = Math.round(x0 + (x1 - 6 - x0) * k), wy = y(wx) + 5, step = f % 6 < 3 && p.progress < 1 ? 1 : 0;
  rect(ctx, wx - 2 + step, wy - 3, 2, 3, '#7b3f2c'); rect(ctx, wx + 2 - step, wy - 3, 2, 3, '#7b3f2c'); rect(ctx, wx - 3, wy - 10, 8, 7, '#1c5a4e'); ellipse(ctx, wx + 0.5, wy - 13, 3, 3, '#e2ab86'); rect(ctx, wx - 3, wy - 11, 8, 2, RED);
  rect(ctx, wx - 3, wy - 17, 8, 2, WOOL); rect(ctx, wx - 2, wy - 19, 6, 2, '#4b2a63'); rect(ctx, wx, wy - 21, 2, 2, RED); cell(ctx, back ? wx - 2 : wx + 3, wy - 13, INK);
  for (let i = 0; i < cols / 4; i++) cell(ctx, (rand(i + 31) * cols + f * 0.2) % cols, (rand(i) * rows + f * (0.25 + rand(i + 7) * 0.3)) % rows, WOOL);
};
