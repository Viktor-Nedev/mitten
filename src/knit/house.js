import { cell, ellipse, FLAKE, motif, rand, rect, taper } from './draw.js';

export const HOUSE = { cols: 104, rows: 84 };

const COLD = { wall: '#8fb2dd', wall2: '#7da2d2', floor: '#5b7cb8', wood: '#5a6fa3', cloth: '#a9c5ea', metal: '#d5e4f6', glow: '#b9d3f0' };
const WARM = { wall: '#f7bf86', wall2: '#f3b072', floor: '#a4533a', wood: '#7b3f2c', cloth: '#d1322b', metal: '#fbe6cf', glow: '#ffcf5c' };

function room(ctx, x, y, w, h, c) {
  rect(ctx, x, y, w, h, c.wall);
  for (let i = 0; i < w; i += 4) rect(ctx, x + i, y, 1, h, c.wall2);
  rect(ctx, x, y + h - 3, w, 3, c.floor);
}

/** The house in section. A room changes from cold yarn to warm yarn when its trap is sorted. */
export function paintHouse(done) {
  const of = (id) => (done.has(id) ? WARM : COLD);
  return ({ ctx, cols, rows, frame }) => {
    for (let i = 0; i < 26; i++) { const y = (rand(i) * rows + frame * (0.25 + rand(i + 3) * 0.3)) % rows; cell(ctx, rand(i + 50) * cols, y, '#cfe6e2'); }
    ellipse(ctx, 52, 80, 51, 4, '#eaf5f3'); for (let x = 8; x < 96; x += 3) cell(ctx, x + rand(x) * 2, 78 + rand(x + 1) * 4, '#bcdad5');
    // shell and roof
    rect(ctx, 10, 28, 84, 49, '#7c2430');
    taper(ctx, 52, 8, 21, 40, 96, '#a81f3a'); for (let y = 10; y < 28; y += 3) taper(ctx, 52, y, 1, 44 + (y - 10) * 2.7, 44 + (y - 10) * 2.7, '#8b1830');
    taper(ctx, 52, 5, 4, 34, 44, '#fbfcff'); rect(ctx, 74, 2, 6, 10, '#7c2430'); rect(ctx, 73, 1, 8, 2, '#fbfcff');
    for (let i = 0; i < 5; i++) if (done.size > i) { const t = (frame * 0.3 + i * 3) % 14; ellipse(ctx, 77 + t * 0.5, 0 + 2 - t * 0.2, 1, 1, '#cfe6e2'); }

    // upstairs: bedroom and bathroom
    let c = of('bed'); room(ctx, 13, 31, 38, 21, c);
    rect(ctx, 16, 42, 25, 7, c.cloth); rect(ctx, 16, 39, 2, 11, c.wood); rect(ctx, 41, 42, 2, 8, c.wood); rect(ctx, 18, 40, 7, 3, '#fbfcff'); for (let x = 27; x < 41; x += 4) rect(ctx, x, 42, 2, 7, c.metal);
    let w = of('window'); rect(ctx, 30, 33, 14, 7, '#fbfcff'); rect(ctx, 31, 34, 12, 5, '#1d2465'); rect(ctx, 36, 34, 1, 5, '#fbfcff');
    if (done.has('window')) { rect(ctx, 29, 33, 4, 8, WARM.cloth); rect(ctx, 41, 33, 4, 8, WARM.cloth); } else for (let i = 0; i < 4; i++) cell(ctx, 32 + ((frame * 0.4 + i * 3) % 14), 41 + (i % 3), w.metal);
    c = of('tap'); room(ctx, 53, 31, 38, 21, c);
    rect(ctx, 57, 42, 14, 4, '#fbfcff'); rect(ctx, 62, 46, 4, 3, '#dbe5f4'); rect(ctx, 63, 37, 2, 5, '#7f8fb4'); rect(ctx, 60, 37, 4, 1, '#7f8fb4');
    if (frame % 6 < 3) cell(ctx, 60, 39 + (frame % 3), done.has('tap') ? '#ff9a6b' : '#2f62c4'); rect(ctx, 59, 33, 10, 1, c.wood);
    const sh = of('shower'); rect(ctx, 76, 33, 13, 16, sh.metal); rect(ctx, 77, 34, 11, 14, done.has('shower') ? '#fbd9b3' : '#b9d3f0'); rect(ctx, 80, 35, 5, 1, '#7f8fb4');
    for (let i = 0; i < 5; i++) cell(ctx, 80 + i, 37 + ((frame + i * 3) % 10), done.has('shower') ? '#ff9a6b' : '#2f62c4');

    // downstairs: kitchen, sitting room, hall
    c = of('fridge'); room(ctx, 13, 54, 25, 21, c);
    rect(ctx, 15, 57, 9, 15, '#fbfcff'); rect(ctx, 15, 63, 9, 1, '#b8c6de'); rect(ctx, 22, 59, 1, 3, '#7f8fb4'); rect(ctx, 22, 66, 1, 4, '#7f8fb4');
    if (done.has('fridge')) { rect(ctx, 25, 58, 4, 5, '#d1322b'); rect(ctx, 24, 60, 1, 2, '#d1322b'); rect(ctx, 25, 57, 4, 1, '#fbfcff'); }
    rect(ctx, 26, 66, 11, 6, c.wood); rect(ctx, 25, 65, 13, 1, c.metal);
    const k = of('drink'); ellipse(ctx, 31, 62, 2.5, 2.4, done.has('drink') ? '#d1322b' : '#6d86b8'); if (done.has('drink')) for (let i = 0; i < 3; i++) cell(ctx, 31 + Math.sin(frame * 0.3 + i) * 1.5, 58 - ((frame * 0.3 + i * 2) % 5), '#fbfcff'); else cell(ctx, 31, 59, k.metal);
    c = of('heat'); room(ctx, 40, 54, 27, 21, c);
    rect(ctx, 43, 63, 15, 5, c.cloth); rect(ctx, 42, 65, 17, 5, c.cloth); rect(ctx, 43, 70, 2, 2, c.wood); rect(ctx, 56, 70, 2, 2, c.wood); rect(ctx, 60, 64, 5, 8, '#fbfcff'); for (let x = 61; x < 65; x += 2) rect(ctx, x, 65, 1, 6, '#c4a7a0');
    rect(ctx, 62, 56, 1, 4, c.wood); rect(ctx, 46, 56, 9, 4, c.glow); rect(ctx, 47, 57, 7, 2, c.wall2);
    const f = of('floor'); rect(ctx, 41, 72, 25, 1, f === WARM ? '#f7b733' : '#5b7cb8'); if (f === COLD) { rect(ctx, 48, 71, 7, 1, '#d5e4f6'); cell(ctx, 55, 70, '#d5e4f6'); }
    c = of('door'); room(ctx, 69, 54, 22, 21, c);
    rect(ctx, 79, 57, 10, 15, done.has('door') ? '#d1322b' : '#3f5c98'); rect(ctx, 81, 59, 6, 4, c.glow); cell(ctx, 80, 65, '#fbe6cf');
    rect(ctx, 71, 58, 6, 1, c.wood); if (done.has('door')) { rect(ctx, 71, 59, 2, 4, '#1c5a4e'); rect(ctx, 74, 59, 3, 3, '#f7b733'); }
    motif(ctx, 49, 15, '#fbfcff', FLAKE);
  };
}
