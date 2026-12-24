import { cell, ellipse, rand, rect, taper } from './draw.js';

const YARN = { R: '#d1322b', D: '#a3221f', W: '#fbfcff', L: '#dbe2f3', P: '#4b2a63', Y: '#f7b733', G: '#1c5a4e', E: '#134339', B: '#7b3f2c', K: '#221a38', S: '#94a3c7' };
const ART = {
  boots: ['.............', '.WWWW..WWWW..', '.WWWW..WWWW..', '.BBBB..BBBB..', '.BBBB..BBBB..', '.BBBB..BBBB..', '.BBBB..BBBB..', '.BBBBB.BBBBB.', '.BBBBBBBBBBBB', '.BBBBBBBBBBBB', '.KKKKKKKKKKKK', '.............'],
  coat: ['....GG.GG....', '...GGG.GGG...', '..GGGGEGGGG..', '.GGGGGEGGGGG.', '.GGGGGEYGGGG.', '.GG.GGEGG.GG.', '.GG.GGEYG.GG.', '.GG.GGEGG.GG.', '.WW.GGEYG.WW.', '....GGEGG....', '...GGGEGGG...', '...WWWWWWW...'],
  scarf: ['.............', '..RRWWRRWWR..', '.RRWWRRWWRRW.', '.RWWRRWWRRWW.', '..WWRRWWRRW..', '......DDDD...', '......RRRR...', '......WWWW...', '......RRRR...', '......WWWW...', '......RRRR...', '......R.R....'],
  hat: ['.....RRR.....', '....RRRRR....', '.....RRR.....', '....PPPPP....', '..PPPPPPPPP..', '..PYPPYPPYP..', '.PPWPPWPPWPP.', '.PPPPPPPPPPP.', 'WWWWWWWWWWWWW', 'WLWLWLWLWLWLW', 'WLWLWLWLWLWLW', '.............'],
  gloves: ['...RRRRR.....', '..RRRRRRR....', '..RRRRRRR....', '..RRWRWRR.RR.', '..RRWWWRRRRR.', '..RRRWRRRRRR.', '..RRRRRRRRR..', '..RRRRRRRR...', '...RRRRR.....', '..WWWWWWW....', '..WLWLWLW....', '..WWWWWWW....'],
  flask: ['.............', '....RRRRR....', '....RRRRR....', '...LLLLLLL...', '...WWWWWSS...', '...WWWWWSSS..', '...RRRRRDD.S.', '...RRRRRDD.S.', '...WWWWWSSS..', '...WWWWWSS...', '...WWWWWSS...', '...LLLLLLL...'],
};
export const GEAR_ICON = { cols: 13, rows: 12 };
export const paintGear = (id) => ({ ctx }) => ART[id].forEach((r, y) => [...r].forEach((ch, x) => ch !== '.' && cell(ctx, x, y, YARN[ch])));

/** A winter day behind the doll. The sky has no stitches, so the felt shows through. */
export function paintYard({ ctx, cols, rows, frame, still }) {
  const f = still ? 0 : frame, low = Math.min(22, Math.round(rows * 0.26));
  const hill = (x, a, b) => Math.sin(x * a + b) * 0.6 + Math.sin(x * a * 2.3 + b) * 0.4;
  for (let i = 0; i < Math.max(2, cols / 60); i++) { // clouds
    const x = ((i * 67 + 14 + f * 0.06) % (cols + 40)) - 20, y = 9 + rand(i + 4) * 9;
    ellipse(ctx, x, y, 9, 2.6, '#eaf4fd'); ellipse(ctx, x - 3, y - 3, 4.5, 3.4, '#eaf4fd'); ellipse(ctx, x + 3.5, y - 2, 3.6, 2.6, '#eaf4fd'); rect(ctx, x - 8, y + 2, 17, 1, '#c6def5');
  }
  for (let x = 0; x < cols; x++) rect(ctx, x, rows - low * 0.86 - hill(x, 0.05, 2) * 4, 1, rows, '#6da6df');
  for (let i = 0; i < cols / 9; i++) {
    const x = Math.round(rand(i + 60) * cols), h = 9 + rand(i + 20) * 7, y = rows - low * 0.45 - h;
    for (let t = 0; t < 3; t++) { taper(ctx, x + 0.5, y + t * h * 0.28, h * 0.44, 1, h * (0.34 + t * 0.16), t % 2 ? '#1a5550' : '#1f6a60', true); rect(ctx, x - 1, y + t * h * 0.28 + 1, 2, 1, '#fbfcff'); }
  }
  for (let x = 0; x < cols; x++) { const y = Math.round(rows - low * 0.5 - hill(x, 0.035, 0.6) * 2.4); rect(ctx, x, y, 1, rows, '#f4f8ff'); if (rand(x * 3) > 0.4) rect(ctx, x, y + 3 + rand(x) * 8, 2, 1, '#c3d7ef'); }
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < cols * rows * 0.004; i++) ctx.fillRect(Math.floor((rand(i + 31) * cols + Math.sin(f * 0.08 + i) * 2 + cols) % cols), Math.floor((rand(i) * rows + f * (0.3 + rand(i + 7) * 0.4)) % rows), 1, 1);
}
