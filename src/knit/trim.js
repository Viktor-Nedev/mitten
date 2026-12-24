import { cell, FLAKE, HEART, motif, rect, taper } from './draw.js';

export const TRIM_ROWS = 15;
/** A knitted border that joins two sections: `a` is the yarn above, `b` the yarn below. */
export const paintTrim = (kind, a, b, c, d = '#fbfcff') => ({ ctx, cols, rows }) => {
  rect(ctx, 0, 0, cols, rows, a);
  rect(ctx, 0, rows - 3, cols, 3, b);
  const teeth = (y, col, up) => { for (let x = 0; x < cols; x++) { const k = Math.abs((x % 6) - 3); rect(ctx, x, up ? y + k : y, 1, up ? 4 - k : 4 - k, col); } };
  if (kind === 'hearts') {
    rect(ctx, 0, 4, cols, rows - 4, c); teeth(1, c, true); teeth(rows - 4, b, true);
    for (let x = Math.round((cols % 10) / 2) - 8; x < cols; x += 10) { motif(ctx, x, 4, d, HEART); cell(ctx, x + 7, 6, d); }
  } else if (kind === 'flakes') {
    rect(ctx, 0, 3, cols, rows - 5, c); teeth(0, c, true); teeth(rows - 3, b, true);
    for (let x = Math.round((cols % 12) / 2) - 9; x < cols; x += 12) { motif(ctx, x, 4, d, FLAKE); cell(ctx, x + 9, 6, '#f6b32e'); cell(ctx, x + 9, 8, '#f6b32e'); cell(ctx, x + 8, 7, '#f6b32e'); cell(ctx, x + 10, 7, '#f6b32e'); }
  } else if (kind === 'pines') {
    rect(ctx, 0, rows - 5, cols, 5, d); rect(ctx, 0, rows - 3, cols, 3, b); teeth(rows - 5, b, true);
    for (let x = Math.round((cols % 14) / 2) - 7, i = 0; x < cols + 7; x += 14, i++) { taper(ctx, x + 0.5, 0, 5, 1, 5, c, true); taper(ctx, x + 0.5, 4, 6, 3, 9, c, true); cell(ctx, x + 7, 5, d); cell(ctx, x + 6, 6, d); cell(ctx, x + 8, 6, d); cell(ctx, x + 7, 7, d); }
  } else {
    rect(ctx, 0, 5, cols, rows, b); teeth(1, b, true);
    for (let x = 0; x < cols; x++) { const k = Math.abs((x % 8) - 4); cell(ctx, x, 6 + k, c); if (k > 1) cell(ctx, x, 5 + k - 1, d); }
  }
};
