import { cell, rect } from './draw.js';
import { ROWS_PER_DAY, YARNS } from '../lib/scarf.js';

export const SCARF = { cols: 36, fringe: 6 };
export const scarfRows = (days) => days.length * ROWS_PER_DAY + SCARF.fringe * 2;

/** Newest day at the top, the way it hangs from the needle. */
export function paintScarf(days) {
  return ({ ctx, cols, rows }) => {
    const f = SCARF.fringe;
    [...days].reverse().forEach((d, i) => {
      const y = f + i * ROWS_PER_DAY;
      rect(ctx, 2, y, cols - 4, ROWS_PER_DAY, d.yarn.hex);
      const light = ['Snowdrop', 'Ice', 'Marigold', 'Rosehip pink'].includes(d.yarn.name);
      if (d.treatment) for (let x = 3; x < cols - 3; x++) { if (x % 4 < 2) cell(ctx, x, y + 1, light ? '#a81f3a' : '#fbfcff'); else cell(ctx, x, y + 2, light ? '#a81f3a' : '#fbfcff'); }
      for (let n = 0; n < d.sense; n++) rect(ctx, cols / 2 - d.sense * 2 + n * 4 + 1, y + 1, 2, 2, light ? '#221a38' : '#ffd45e');
    });
    if (!days.length) return;
    for (let x = 3; x < cols - 3; x += 3) { rect(ctx, x, 1, 1, f - 1, days.at(-1).yarn.hex); rect(ctx, x, rows - f, 1, f - 1, days[0].yarn.hex); }
  };
}

/** Little samples that explain the marks, in the same stitches as the scarf. */
export const KEY = { cols: 16, rows: 8 };
export const paintKey = (kind) => ({ ctx }) => {
  rect(ctx, 0, 0, 16, 8, '#2f6ad0');
  if (kind === 'dots') for (const x of [5, 9]) rect(ctx, x, 3, 2, 2, '#ffd45e');
  if (kind === 'zigzag') for (let x = 1; x < 15; x++) cell(ctx, x, x % 4 < 2 ? 3 : 4, '#fbfcff');
  if (kind === 'yarns') YARNS.slice(1, 7).forEach((y, i) => rect(ctx, Math.round((i * 16) / 6), 0, 3, 8, y.hex));
};
