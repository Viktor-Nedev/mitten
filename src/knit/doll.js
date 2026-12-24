import { cell, ellipse, HEART, motif, rand, rect, taper } from './draw.js';

export const DOLL = { cols: 56, rows: 84, foot: 79 };
const SKIN = '#d9a07c', SKIN2 = '#c78a66', RED = '#d1322b', DEEP = '#a3221f', WOOL = '#fbfcff', INK = '#221a38', MARI = '#f7b733', PINE = '#1c5a4e', PINE2 = '#134339', PLUM = '#4b2a63';

/** A knitted person. `on` is the set of pieces they are wearing. */
export function paintDoll(on, snow = true) {
  return ({ ctx, frame }) => {
    const has = (s) => on.has(s);
    if (snow) ellipse(ctx, 28, 79, 20, 4, '#fbfcff');
    const bob = Math.sin(frame * 0.12) > 0.3 ? 1 : 0;

    // legs and feet
    for (const s of [-1, 1]) {
      const x = 28 + s * 6;
      rect(ctx, x - 3, 56, 7, 20, '#3a3f8f'); rect(ctx, x + 2, 56, 2, 20, '#2b2f72');
      if (has('boots')) { rect(ctx, x - 4, 68, 9, 10, '#7b3f2c'); rect(ctx, x - 5 + (s > 0 ? 1 : 0), 74, 10, 4, '#7b3f2c'); rect(ctx, x - 4, 67, 9, 2, WOOL); rect(ctx, x - 5 + (s > 0 ? 1 : 0), 78, 10, 1, INK); }
      else { rect(ctx, x - 4 + (s > 0 ? 1 : 0), 74, 8, 4, '#f39bb0'); rect(ctx, x - 3, 72, 7, 2, '#f39bb0'); }
    }
    // arms: the right one lifts when it holds the flask
    const coat = has('coat'), body = coat ? PINE : '#8fc1ee', dark = coat ? PINE2 : '#6ba3d8';
    const lift = has('flask');
    rect(ctx, 11, 38 + bob, 6, 17, dark); rect(ctx, 11, 38 + bob, 4, 17, body);
    if (lift) { rect(ctx, 39, 38 + bob, 6, 11, dark); rect(ctx, 42, 45 + bob, 6, 4, dark); } else rect(ctx, 39, 38 + bob, 6, 17, dark);
    const hand = (x, y, flip) => {
      if (has('gloves')) { ellipse(ctx, x, y + 1, 3.4, 3.6, RED); rect(ctx, x - 3, y - 3, 7, 2, WOOL); rect(ctx, x + (flip ? -5 : 4), y, 2, 2, RED); cell(ctx, x, y + 1, WOOL); cell(ctx, x - 1, y, WOOL); cell(ctx, x + 1, y, WOOL); }
      else ellipse(ctx, x, y + 1, 2.4, 2.6, SKIN);
    };
    hand(14, 56 + bob, false);
    // body
    taper(ctx, 28, 36 + bob, coat ? 28 : 22, 20, coat ? 29 : 24, body);
    for (let i = 0; i < (coat ? 28 : 22); i++) rect(ctx, 28 + (10 + i * (coat ? 0.16 : 0.09)) - 4, 36 + bob + i, 4, 1, dark);
    if (coat) { rect(ctx, 28, 38 + bob, 1, 26, PINE2); for (const y of [44, 50, 56]) rect(ctx, 30, y + bob, 2, 2, MARI); rect(ctx, 18, 55 + bob, 7, 1, PINE2); rect(ctx, 14, 62 + bob, 29, 2, WOOL); }
    else motif(ctx, 26, 43 + bob, WOOL, HEART);
    // flask
    if (lift) {
      rect(ctx, 44, 35 + bob, 7, 11, '#c9d3e8'); rect(ctx, 49, 35 + bob, 2, 11, '#94a3c7'); rect(ctx, 45, 32 + bob, 5, 3, RED);
      for (let i = 0; i < 3; i++) cell(ctx, 46 + i * 1.5 + Math.sin(frame * 0.3 + i), 30 - ((frame * 0.3 + i * 3) % 8) + bob, WOOL);
      hand(44, 44 + bob, true);
    } else hand(42, 56 + bob, true);
    // head
    rect(ctx, 25, 33 + bob, 7, 5, SKIN2);
    ellipse(ctx, 28, 23 + bob, 11, 12, SKIN); 
    rect(ctx, 16, 23 + bob, 2, 4, SKIN2); rect(ctx, 39, 23 + bob, 2, 4, SKIN2);
    const blink = frame % 40 === 0;
    for (const x of [23, 33]) rect(ctx, x, blink ? 25 + bob : 23 + bob, 2, blink ? 1 : 3, INK);
    rect(ctx, 19, 27 + bob, 3, 2, '#ec8f86'); rect(ctx, 35, 27 + bob, 3, 2, '#ec8f86');
    if (!has('scarf')) { rect(ctx, 26, 30 + bob, 5, 1, '#8c3b34'); cell(ctx, 25, 29 + bob, '#8c3b34'); cell(ctx, 31, 29 + bob, '#8c3b34'); }
    if (has('scarf')) {
      for (let y = 28; y < 38; y++) { const w = y < 31 ? 21 : 24; for (let x = 0; x < w; x++) cell(ctx, 28 - w / 2 + x, y + bob, (x + y) % 6 < 3 ? RED : WOOL); }
      const sway = Math.round(Math.sin(frame * 0.15) * 1);
      for (let y = 38; y < 53; y++) for (let x = 0; x < 6; x++) cell(ctx, 32 + x + (y > 45 ? sway : 0), y + bob, y > 51 ? (x % 2 ? RED : body) : y % 4 < 2 ? RED : WOOL);
      rect(ctx, 32, 37 + bob, 6, 2, DEEP);
    }
    if (has('hat')) {
      for (let i = 0; i < 9; i++) { const w = Math.round(12 * Math.sqrt(1 - ((8 - i) / 9) ** 2)); rect(ctx, 28 - w, 6 + i + bob, w * 2 + 1, 1, PLUM); }
      rect(ctx, 16, 13 + bob, 25, 3, PLUM);
      for (let x = 0; x < 25; x += 1) if ((x >> 1) % 2) { cell(ctx, 16 + x, 10 + bob, MARI); cell(ctx, 16 + x, 12 + bob, WOOL); }
      rect(ctx, 15, 15 + bob, 27, 5, WOOL); for (let x = 15; x < 42; x += 2) rect(ctx, x, 15 + bob, 1, 5, '#d5dcf0');
      ellipse(ctx, 28, 5 + bob, 4, 4, RED); for (let i = 0; i < 8; i++) cell(ctx, 25 + rand(i) * 7, 2 + rand(i + 9) * 6 + bob, DEEP);
    }
  };
}
