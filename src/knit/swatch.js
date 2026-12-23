import { cell, ellipse, rect } from './draw.js';

export const SWATCH = { cols: 38, rows: 40 };
const WOOL = '#fbfcff', INK = '#221a38', RED = '#c9281f';

function square(ctx, c, c2, edge) {
  rect(ctx, 0, 0, 38, 40, edge);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 38; x++) if ((x + y) % 2 && (x < 3 || x > 34 || y < 3 || y > 36)) cell(ctx, x, y, WOOL);
  rect(ctx, 3, 3, 32, 34, c);
  for (let y = 6; y < 36; y += 5) for (let x = 5 + (y % 2) * 3; x < 34; x += 6) cell(ctx, x, y, c2);
}

/** An iced drink and five days that pass one by one. */
export function paintIce({ ctx, frame, still }) {
  square(ctx, '#2f62c4', '#5b93e0', '#1d3f8c');
  for (let i = 0; i < 18; i++) { const w = 14 - Math.floor(i / 6); rect(ctx, 19 - w / 2, 9 + i, w, 1, i < 4 ? '#cfe3f8' : '#8fc1ee'); }
  rect(ctx, 14, 13, 5, 5, WOOL); rect(ctx, 19, 17, 5, 5, '#e6f1fc'); rect(ctx, 14, 20, 4, 4, WOOL);
  rect(ctx, 22, 5, 2, 13, '#ff8d9c'); rect(ctx, 24, 5, 3, 2, '#ff8d9c');
  const n = still ? 5 : Math.min(5, Math.floor((frame % 64) / 8));
  for (let i = 0; i < 5; i++) rect(ctx, 6 + i * 5.6, 31, 4, 4, i < n ? '#ffd45e' : '#1d3f8c');
}

/** A thermometer that climbs to the line where you call. */
export function paintFever({ ctx, frame, still }) {
  square(ctx, '#f6b32e', '#ffd675', '#b4660c');
  ellipse(ctx, 15, 30, 5, 5, WOOL); rect(ctx, 12, 6, 7, 22, WOOL); rect(ctx, 13, 5, 5, 1, WOOL);
  const t = still ? 40 : frame % 72, h = Math.min(17, Math.floor(t / 2) + 2), high = h >= 17;
  ellipse(ctx, 15, 30, 3, 3, RED); rect(ctx, 14, 28 - h, 3, h, RED);
  for (let y = 9; y < 26; y += 4) rect(ctx, 21, y, 2, 1, INK);
  rect(ctx, 21, 11, 6, 2, high && (still || frame % 6 < 3) ? RED : INK);
  if (high) { rect(ctx, 28, 16, 3, 10, RED); rect(ctx, 28, 28, 3, 3, RED); }
}

/** A hand whose fingertips lose their feeling. */
export function paintNumb({ ctx, frame, still }) {
  square(ctx, '#d96a8f', '#ee9ab3', '#8d2150');
  const S = '#e2ab86', D = '#c78a66';
  const cold = still ? 6 : Math.round(3.5 - 3.5 * Math.cos(frame * 0.09));
  [[9, 13], [14, 8], [19, 7], [24, 10]].forEach(([x, y]) => {
    rect(ctx, x, y + 1, 4, 27 - y, S); rect(ctx, x + 1, y, 2, 1, S); rect(ctx, x + 3, y + 2, 1, 20 - y, D);
    if (cold) { rect(ctx, x, y + 1, 4, cold, '#8fc1ee'); rect(ctx, x + 1, y, 2, 1, '#cfe3f8'); }
  });
  rect(ctx, 9, 22, 19, 10, S); rect(ctx, 11, 32, 15, 5, S); rect(ctx, 11, 34, 15, 1, D);
  for (let i = 0; i < 7; i++) rect(ctx, 27 + i * 0.8, 27 - i, 4, 3, S);
  if (cold > 2) rect(ctx, 32, 21, 4, 2, '#8fc1ee');
}

const ART = {
  clock: ['...#####...', '..#ooooo#..', '.#ooo#ooo#.', '#oooo#oooo#', '#oooo#oooo#', '#oooo###oo#', '#ooooooooo#', '#ooooooooo#', '.#ooooooo#.', '..#ooooo#..', '...#####...'],
  phone: ['.#######...', '.#ooooo#...', '.#ooooo#.x.', '.#ooooo#..x', '.#ooooo#x.x', '.#ooooo#..x', '.#ooooo#.x.', '.#ooooo#...', '.#######...', '.###o###...', '.#######...'],
  house: ['.....#.....', '....###.xx.', '...#####xx.', '..#######x.', '.#########.', '###########', '.ooooooooo.', '.oxxoo##oo.', '.oxxoo##oo.', '.ooooo##oo.', '.ooooo##oo.'],
};
export const ICON = { cols: 15, rows: 17 };
export const paintIcon = (name, bg, colors) => ({ ctx }) => {
  rect(ctx, 0, 0, 15, 17, bg);
  ART[name].forEach((r, y) => [...r].forEach((ch, x) => ch !== '.' && cell(ctx, x + 2, y + 3, colors[ch])));
};
