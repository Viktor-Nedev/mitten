import { cell, ellipse, FLAKE, motif, rand, rect, taper } from './draw.js';

export const NURSE = { cols: 56, rows: 84, foot: 80 };
const SKIN = '#a86f4c', SKIN2 = '#8c5939', HAIR = '#2b1b2e', SCRUB = '#8fc1ee', DARK = '#6ba3d8', WOOL = '#fbfcff', INK = '#221a38';

/** A nurse reading the diary. The stripes on the clipboard are the scarf. */
export function paintNurse(colors) {
  return ({ ctx, frame, still }) => {
    const f = still ? 1 : frame, bob = Math.sin(f * 0.11) > 0.3 ? 1 : 0, read = f % 56 < 34;
    // legs and shoes
    for (const s of [-1, 1]) { const x = 26 + s * 6; rect(ctx, x - 3, 56, 8, 20, SCRUB); rect(ctx, x + 3, 56, 2, 20, DARK); rect(ctx, x - 4, 76, 10, 4, WOOL); rect(ctx, x - 4, 79, 10, 1, '#b9c6e4'); }
    // hair behind, body, sleeves
    ellipse(ctx, 26, 6 + bob, 5, 4.5, HAIR); ellipse(ctx, 26, 20 + bob, 13, 13, HAIR);
    rect(ctx, 9, 37 + bob, 7, 11, DARK); rect(ctx, 10, 48 + bob, 5, 9, SKIN); ellipse(ctx, 12, 58 + bob, 2.6, 2.6, SKIN);
    taper(ctx, 26.5, 35 + bob, 27, 22, 26, SCRUB); rect(ctx, 34, 38 + bob, 4, 24, DARK);
    rect(ctx, 23, 33 + bob, 7, 4, SKIN2); for (let i = 0; i < 5; i++) rect(ctx, 22 + i, 35 + i + bob, 9 - i * 2, 1, SKIN);
    // stethoscope, pocket with a heart badge
    for (let i = 0; i < 12; i++) { cell(ctx, 20 - (i < 3 ? 1 : 0), 35 + i + bob, INK); cell(ctx, 32 + (i < 3 ? 1 : 0), 35 + i + bob, INK); }
    rect(ctx, 20, 47 + bob, 13, 1, INK); rect(ctx, 26, 48 + bob, 1, 3, INK); ellipse(ctx, 26, 52 + bob, 1.5, 1.5, '#d5dcf0');
    rect(ctx, 17, 55 + bob, 7, 1, DARK);
    // head
    ellipse(ctx, 26, 22 + bob, 10, 11, SKIN); for (let i = 0; i < 5; i++) rect(ctx, 17 + (i > 2 ? 0 : 1), 11 + i + bob, 19 - i * (i > 2 ? 2 : 0), 1, HAIR);
    rect(ctx, 15, 16 + bob, 3, 9, HAIR); rect(ctx, 35, 16 + bob, 3, 9, HAIR);
    const blink = f % 44 === 0, look = read ? 1 : 0;
    for (const x of [21, 30]) rect(ctx, x + look, (blink ? 24 : 22 + look) + bob, 2, blink ? 1 : 3, INK);
    rect(ctx, 18, 26 + bob, 2, 2, '#cf7f68'); rect(ctx, 33, 26 + bob, 2, 2, '#cf7f68');
    rect(ctx, 24, 29 + bob, 5, 1, '#6e2b2b'); cell(ctx, 23, 28 + bob, '#6e2b2b'); cell(ctx, 29, 28 + bob, '#6e2b2b');
    rect(ctx, 25, 11 + bob, 3, 1, WOOL); // hair band
    // clipboard and the arm that holds it
    rect(ctx, 37, 37 + bob, 6, 9, DARK); rect(ctx, 34, 41 + bob, 17, 21, '#8a4f2b'); rect(ctx, 36, 44 + bob, 13, 16, WOOL); rect(ctx, 40, 39 + bob, 5, 3, '#c9d1ea');
    const shown = still ? 6 : Math.min(6, Math.floor((f % 56) / 5) + 1);
    for (let i = 0; i < shown; i++) rect(ctx, 38, 46 + i * 2 + bob, 9, 2, colors[i % colors.length]);
    rect(ctx, 33, 54 + bob, 5, 5, SKIN); rect(ctx, 38, 55 + bob, 2, 1, SKIN2); rect(ctx, 38, 57 + bob, 2, 1, SKIN2);
  };
}

/** A warm room around them: window, lamp, plant and a rug. The wall is bare felt. `at` gives the floor line under the nurse. */
export const paintRoom = (at) => ({ ctx, cols, rows, frame, still }) => {
  const { x, y } = at(cols, rows), f = still ? 0 : frame, wide = cols > 90, floor = y - 5;
  rect(ctx, 0, floor, cols, rows, '#7c4437'); rect(ctx, 0, floor, cols, 1, '#f6b32e'); rect(ctx, 0, floor + 1, cols, 1, '#5b2f26');
  for (let r = floor + 5; r < rows; r += 5) for (let c = 0; c < cols; c++) if ((c + r * 3) % 17) cell(ctx, c, r, '#69372c');
  for (let i = 0; i < cols; i += 22) motif(ctx, i + 6, rows - 11, '#8d5243', FLAKE);
  // rug
  const w = wide ? 40 : 34;
  for (let i = 0; i < 8; i++) { const half = Math.round(w / 2 * Math.sqrt(1 - ((i - 3.5) / 4.6) ** 2)); rect(ctx, x - half, y - 3 + i, half * 2 + 1, 1, i === 0 || i === 7 ? '#fbfcff' : i % 3 === 1 ? '#f6b9c1' : '#a81f3a'); }
  // window with the winter outside
  const W = wide ? 30 : 22, H = wide ? 26 : 20, wx = Math.round(Math.min(cols - W - 3, x + (wide ? -W / 2 + 6 : 0))), wy = Math.max(3, y - (wide ? 72 : 66));
  if (wide) {
    rect(ctx, wx - 2, wy - 2, W + 4, H + 4, '#fbfcff'); rect(ctx, wx, wy, W, H, '#2a3a94');
    ellipse(ctx, wx + W - 7, wy + 6, 3, 3, '#ffe0a3');
    for (let i = 0; i < W; i++) rect(ctx, wx + i, wy + H - 6 - Math.round(Math.sin(i * 0.3) * 1.6), 1, 6 + Math.round(Math.sin(i * 0.3) * 1.6), '#d9d4f2');
    for (const [px, h] of [[5, 11], [12, 8]]) taper(ctx, wx + px + 0.5, wy + H - 4 - h, h, 1, h * 0.7, '#1b4457', true);
    for (let i = 0; i < 16; i++) cell(ctx, wx + Math.floor(rand(i) * W), wy + Math.floor((rand(i + 9) * H + f * (0.25 + rand(i + 3) * 0.3)) % H), '#ffffff');
    rect(ctx, wx + W / 2, wy, 1, H, '#fbfcff'); rect(ctx, wx, wy + 11, W, 1, '#fbfcff'); rect(ctx, wx - 4, wy + H + 1, W + 8, 2, '#d5dcf0');
    // plant and a small picture on the near side
    const px = Math.min(cols - 8, x + 31);
    if (px > x + 24) { taper(ctx, px, floor - 5, 9, 10, 7, '#c9562f'); rect(ctx, px - 6, floor - 6, 12, 2, '#a8411f'); for (const [dx, h] of [[-5, 9], [-2, 14], [2, 12], [5, 8]]) ellipse(ctx, px + dx, floor - 6 - h / 2 + (Math.sin(f * 0.05 + dx) > 0.6 ? 1 : 0), 1.8, h / 2, dx % 2 ? '#2f9a7f' : '#1f7a6a'); }
  }
};
