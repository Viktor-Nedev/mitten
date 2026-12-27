import { cell, ellipse, rand, rect, taper } from './draw.js';

const INK = { R: '#d1322b', D: '#a3221f', W: '#fbfcff', L: '#c3cfea', Y: '#f7b733', G: '#1f7a6a', E: '#134339', B: '#7b3f2c', T: '#c98d5a', K: '#221a38', S: '#94a3c7', N: '#2f5fc4', P: '#4b2a63' };
const ART = {
  bag: ['....KKKK.....', '...K....K....', '...K.GG.K....', '.TTTTGGTTTTT.', '.TTTTTTTTTTT.', '.TTTTRRRTTTT.', '.TTTRRRRRTTT.', '.TTTRRRRRTTT.', '.TTTTRRRTTTT.', '.TTTTTTTTTTT.', '.BBBBBBBBBBB.', '.............'],
  soup: ['...W..W......', '....W..W.....', '...W..W......', '.............', '.NNNNNNNNNNN.', 'NYYRYYYGYYRYN', '.NNNNNNNNNNN.', '.NNNNNNNNNNN.', '..NNNNNNNNN..', '...NNNNNNN...', '....WWWWW....', '.............'],
  car: ['.............', '....RRRRR....', '...RLLRLLR...', '..RLLLRLLLR..', '.RRRRRRRRRRR.', 'YRRRRRRRRRRRR', 'RRRRRRRRRRRRR', 'DKKKDDDDKKKDD', '.KSK....KSK..', '.KKK....KKK..', '.............', '.............'],
  shovel: ['.........BB..', '........BB...', '.......BB....', '......BB.....', '.....BB......', '..SSBB.......', '.SSSSS.......', '.LSSSSS......', '.LLSSS....W..', '..LLS...WWWW.', '...L..WWWWWWW', '....WWWWWWWWW'],
  mug: ['....W..W.....', '...W..W......', '....W..W.....', '.............', '..RRRRRRRR...', '..RRRRRRRRRR.', '..RWRRWRRR.R.', '..WWWWWWRR.R.', '..RWRRWRRRRR.', '..RRRRRRRR...', '...RRRRRR....', '.............'],
  thermo: ['.....WWW.....', '.....WLW.....', '.....WLW.K...', '.....WLW.....', '.....WRW.K...', '.....WRW.....', '.....WRW.K...', '....WWRWW....', '....WRRRW....', '....WRRRW....', '....WWWWW....', '.............'],
  phone: ['...KKKKKKK...', '...KNNNNNK...', '...KNWNWNK...', '...KNWWWNK...', '...KNNWNNK...', '...KNNNNNK...', '...KNNNNNK...', '...KYYYYYK...', '...KNNNNNK...', '...KKKKKKK...', '...KKKSKKK...', '...KKKKKKK...'],
  gloves: ['...RRRRR.....', '..RRRRRRR....', '..RRRRRRR....', '..RRWRWRR.RR.', '..RRWWWRRRRR.', '..RRRWRRRRRR.', '..RRRRRRRRR..', '..RRRRRRRR...', '...RRRRR.....', '..WWWWWWW....', '..WLWLWLW....', '..WWWWWWW....'],
  flask: ['.............', '....RRRRR....', '....RRRRR....', '...LLLLLLL...', '...WWWWWSS...', '...WWWWWSSS..', '...RRRRRDD.S.', '...RRRRRDD.S.', '...WWWWWSSS..', '...WWWWWSS...', '...WWWWWSS...', '...LLLLLLL...'],
  boots: ['.............', '.WWWW..WWWW..', '.WWWW..WWWW..', '.BBBB..BBBB..', '.BBBB..BBBB..', '.BBBB..BBBB..', '.BBBB..BBBB..', '.BBBBB.BBBBB.', '.BBBBBBBBBBBB', '.BBBBBBBBBBBB', '.KKKKKKKKKKKK', '.............'],
};
export const THING = { cols: 13, rows: 12 };
const put = (ctx, id, x, y, flat) => ART[id].forEach((r, j) => [...r].forEach((ch, i) => ch !== '.' && cell(ctx, x + i, y + j, flat ?? INK[ch])));
export const paintThing = (id) => ({ ctx }) => put(ctx, id, 0, 0);

/** The things someone asked for, pegged on a line. */
export const paintAsked = (get) => ({ ctx, cols }) => {
  const list = get(), gap = cols / Math.max(1, list.length);
  for (let x = 0; x < cols; x++) cell(ctx, x, 2 + Math.round(2 * Math.sin((((x / gap) % 1)) * Math.PI)), '#7b3f2c');
  list.forEach((id, i) => { const x = Math.round((i + 0.5) * gap) - 6; put(ctx, id, x, 7); for (const p of [3, 8]) rect(ctx, x + p, 3, 1, 4, '#d99f60'); });
};

/** Two shelves that fill up. What is still missing shows as a pale shape. */
export const shelves = (each) => ({ cols: each * 20, rows: Math.ceil(8 / each) * 23 });
export const paintShelf = (items, has, each) => ({ ctx, cols, rows, frame, still }) => {
  for (let y = 18; y < rows; y += 23) { rect(ctx, 0, y, cols, 2, '#c98d5a'); rect(ctx, 0, y + 2, cols, 1, '#7b3f2c'); for (const x of [8, cols - 10]) rect(ctx, x, y + 3, 2, 2, '#7b3f2c'); }
  items.forEach((t, i) => { const x = 4 + (i % each) * 20, y = 6 + Math.floor(i / each) * 23, ok = has(t.id); put(ctx, t.icon, x, y + (ok && !still && (frame + i * 9) % 60 < 3 ? -1 : 0), ok ? null : '#cf6a80'); });
};

/** A wall thermometer. The wool rises to the reading and turns red at the line where you call. */
export const THERMO = { cols: 36, rows: 92 };
const DIGIT = { 0: '111101101101111', 2: '111001111100111', 3: '111001011001111', 1: '010110010010111', 4: '101101111001001', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111' };
export const paintThermo = (get) => ({ ctx, frame, still }) => {
  const { tempC, fever, unit } = get(), y = (t) => Math.round(70 - ((t - 35) / 6) * 56), bad = tempC != null && (tempC < 36 || tempC >= fever);
  rect(ctx, 0, 0, 36, 92, '#efe3c8'); for (let i = 1; i < 91; i += 3) { rect(ctx, 1, i, 1, 2, '#b99a5c'); rect(ctx, 34, i, 1, 2, '#b99a5c'); } for (let i = 1; i < 35; i += 3) { rect(ctx, i, 1, 2, 1, '#b99a5c'); rect(ctx, i, 90, 2, 1, '#b99a5c'); }
  rect(ctx, 16, 8, 1, 1, '#7b3f2c'); ellipse(ctx, 13, 79, 7, 7, '#fbfcff'); rect(ctx, 9, 9, 9, 68, '#fbfcff'); rect(ctx, 10, 8, 7, 1, '#fbfcff'); rect(ctx, 18, 10, 1, 62, '#cbb98f');
  const marks = unit === 'F' ? [96, 98, 100, 102, 104].map((f) => [((f - 32) * 5) / 9, f]) : [36, 37, 38, 39, 40].map((t) => [t, t]);
  for (const [t, n] of marks) { rect(ctx, 18, y(t), 2, 1, '#b08a4c'); [...String(n)].forEach((d, i) => [...DIGIT[d]].forEach((ch, k) => ch === '1' && cell(ctx, 23 + i * 4 + (k % 3), y(t) - 2 + Math.floor(k / 3), '#221a38'))); }
  rect(ctx, 3, y(fever), 6, 2, '#d1322b'); rect(ctx, 3, y(fever) - 5, 2, 4, '#d1322b');
  const c = bad ? (still || frame % 6 < 4 ? '#d1322b' : '#ff6a5c') : tempC == null ? '#9fb0d8' : '#1f7a6a', top = tempC == null ? 74 : y(Math.max(35, Math.min(41, tempC)));
  ellipse(ctx, 13, 79, 5, 5, c); rect(ctx, 12, top, 3, 78 - top, c);
};

/** A mitten that opens and closes with a slow breath: 4 seconds in, 6 seconds out, at 8 frames a second. */
export const BREATH = { cols: 84, rows: 80, in: 32, out: 48 };
export function breathAt(frame) { const k = frame % (BREATH.in + BREATH.out), inn = k < BREATH.in, t = inn ? k / BREATH.in : 1 - (k - BREATH.in) / BREATH.out; return { inn, size: (1 - Math.cos(t * Math.PI)) / 2, round: Math.floor(frame / (BREATH.in + BREATH.out)) }; }
export const paintBreath = (tell) => ({ ctx, frame, still }) => {
  const b = still ? { inn: true, size: 0.6, round: 0 } : breathAt(frame), s = 0.62 + b.size * 0.38; tell(b, still);
  for (const [r, c] of [[38, '#26306f'], [32, '#33418d'], [26, '#5a63b4']]) { const R = r * (0.72 + b.size * 0.28); ellipse(ctx, 41, 40, R, R, c); }
  const w = 17 * s, top = 40 - 24 * s, mid = 40 - 6 * s, low = 40 + 14 * s;
  ellipse(ctx, 40, mid, w, mid - top, '#d1322b'); rect(ctx, 40 - w, mid, w * 2 + 1, low - mid, '#d1322b'); rect(ctx, 40 + w - 2, mid, 3, low - mid, '#a3221f');
  ellipse(ctx, 40 + w + 5 * s, mid + 5 * s, 6 * s, 7 * s, '#d1322b'); rect(ctx, 40 + w - 1, mid + 6 * s, 9 * s, 10 * s, '#d1322b');
  rect(ctx, 39 - w, low, w * 2 + 3, 11 * s, '#fbfcff'); for (let x = 39 - w; x < 41 + w; x += 2) rect(ctx, x, low, 1, 11 * s, '#c9d1ea');
  const h = 1 + b.size * 1.4, heart = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
  heart.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') rect(ctx, 40 + (i - 3.5) * h, mid + (j - 1) * h, Math.ceil(h), Math.ceil(h), '#ffd9df'); }));
  for (let i = 0; i < 14; i++) cell(ctx, (rand(i) * 84 + frame * 0.05) % 84, (rand(i + 40) * 80 + (still ? 0 : frame * 0.12)) % 80, '#fbfcff');
};

/** Snowy ground, hills and pines around the house. The sky has no stitches. */
export const paintGarden = (at) => ({ ctx, cols, rows, frame, still }) => {
  const f = still ? 0 : frame, foot = at(cols, rows), y = (x) => Math.round(foot.y - 2 + Math.sin(x * 0.05) * 1.5 + Math.sin(x * 0.13) * 0.8);
  for (let x = 0; x < cols; x++) rect(ctx, x, foot.y - 17 - Math.sin(x * 0.04 + 2) * 5 - Math.sin(x * 0.11) * 2, 1, rows, '#1c5a52');
  for (let i = 0; i < cols / 8; i++) { const x = Math.round(rand(i + 11) * cols), h = 12 + rand(i + 30) * 12, b = y(x) + 1; for (let t = 0; t < 3; t++) { taper(ctx, x + 0.5, b - h + t * h * 0.28, h * 0.44, 1, h * (0.34 + t * 0.16), t % 2 ? '#0c332e' : '#134a42', true); rect(ctx, x - 1, b - h + t * h * 0.28 + 1, 2, 1, '#eaf5f3'); } }
  for (let x = 0; x < cols; x++) { rect(ctx, x, y(x), 1, rows, '#eaf5f3'); for (let k = 0; k < (rows - y(x)) / 12; k++) if (rand(x * 3 + k * 7) > 0.6) rect(ctx, x, y(x) + 4 + k * 12 + rand(x + k) * 10, 2, 1, '#bcdad5'); }
  for (let i = 0; i < cols * rows * 0.003; i++) cell(ctx, (rand(i + 31) * cols + Math.sin(f * 0.08 + i) * 2 + cols) % cols, (rand(i) * rows + f * (0.25 + rand(i + 7) * 0.35)) % rows, '#fbfcff');
};

/** The wooden peg rail a scarf hangs from. */
export const RAIL = { cols: 44, rows: 7 };
export const paintRail = ({ ctx }) => { rect(ctx, 0, 1, 44, 3, '#c98d5a'); rect(ctx, 0, 4, 44, 1, '#7b3f2c'); for (const x of [3, 14, 28, 39]) { rect(ctx, x, 2, 2, 5, '#7b3f2c'); cell(ctx, x, 2, '#e8b98a'); } };
