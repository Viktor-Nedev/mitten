import { cell, ellipse, FLAKE, HEART, lettering, motif, rect } from './draw.js';

export const BIG = { cols: 66, rows: 92 };
/** Three made-up days. The answers follow the same rules as lib/caution.js. */
export const DAYS = [
  { temp: '−4°', day: 2, feel: 'cold air stings', answer: 'Stay in', knit: ['STAY', 'IN'], yarn: '#f6b32e', dark: '#d48d12', ink: '#221a38' },
  { temp: '4°', day: 9, feel: 'low on energy', answer: 'Wrap up', knit: ['WRAP', 'UP'], yarn: '#2f6ad0', dark: '#2350a4', ink: '#fbfcff' },
  { temp: '8°', day: 11, feel: 'a steady day', answer: 'Go', knit: ['GO'], yarn: '#1f7a6a', dark: '#145a4e', ink: '#fbfcff' },
];
const WOOL = '#fbfcff', DROP = 32, SWAP = 20, HOLD = 40;
export const LOOP = DROP + SWAP + HOLD;

function body(ctx, d, dy, blank) {
  const top = 40 + dy;
  // thumb, then hand; the mitten hangs from its cuff with the fingers down
  for (let i = 0; i < 24; i++) { const w = i < 17 ? 10 : Math.round(10 * Math.sqrt(1 - ((i - 17) / 7.5) ** 2)); rect(ctx, 50 + Math.min(5, i * 0.45) + (10 - w) / 2, top + 7 + i, w, 1, i % 6 === 5 ? d.dark : d.yarn); }
  for (let i = 0; i < 49; i++) {
    const w = i < 32 ? 40 : Math.round(40 * Math.sqrt(1 - ((i - 32) / 17.5) ** 2) / 2) * 2;
    rect(ctx, 32 - w / 2, top + i, w, 1, d.yarn);
  }
  for (let x = 12; x < 52; x++) { if ((x >> 1) % 2) { cell(ctx, x, top + 1, WOOL); cell(ctx, x, top + 28, WOOL); } if (x % 2) { cell(ctx, x, top + 3, d.dark); cell(ctx, x, top + 26, d.dark); } }
  const one = d.knit.length === 1;
  if (!blank) d.knit.forEach((t, i) => lettering(ctx, t, 32, top + (one ? 6 : 4 + i * 10), one ? 17 : 11, d.ink, 'center'));
  motif(ctx, 29, top + 32, WOOL, FLAKE);
  cell(ctx, 32, top + 42, WOOL); cell(ctx, 31, top + 43, WOOL); cell(ctx, 33, top + 43, WOOL); cell(ctx, 32, top + 44, WOOL);
}

function token(ctx, d, i, x, y) {
  if (i === 0) lettering(ctx, d.temp, x, y - 7, 13, WOOL, 'center');
  if (i === 1) { ellipse(ctx, x, y, 7, 7, '#ffc9cf'); lettering(ctx, String(d.day), x + 0.5, y - 6, 11, '#221a38', 'center'); }
  if (i === 2) { ellipse(ctx, x, y, 6, 6, '#8fc1ee'); motif(ctx, x - 2, y - 2, '#a81f3a', HEART); }
}

/** The forecast, the treatment day and the side effect drop in at the cuff, and an answer is knitted. */
export function paintMitten(show) {
  return ({ ctx, frame, still }) => {
    const { from, to, t: raw } = show(frame), t = still ? LOOP : raw;
    const land = [16, 23, 30].some((k) => t === k || t === k + 1) ? 1 : 0;
    ctx.fillStyle = '#ffc9cf';
    for (let y = 0; y < 31; y++) { cell(ctx, 12, y, y % 3 ? '#ffc9cf' : '#e58a98'); cell(ctx, 53, y, y % 3 ? '#ffc9cf' : '#e58a98'); }
    for (let i = 0; i < 3; i++) {
      const k = t - i * 7, y = -8 + (k * k) / 6;
      if (k > 0 && y < 44) token(ctx, DAYS[to], i, 32, y);
    }
    const rows = t < DROP ? 0 : (t - DROP) * 2.6;
    body(ctx, DAYS[from], land, t > 2); // the old answer goes before the new one is knitted
    if (rows > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 66, 40 + Math.round(rows)); ctx.clip(); body(ctx, DAYS[to], land); ctx.restore(); }
    // cuff in rib
    rect(ctx, 10, 30 + land, 45, 11, WOOL);
    for (let x = 10; x < 55; x += 3) rect(ctx, x, 30 + land, 1, 11, '#c9d1ea');
    rect(ctx, 10, 33 + land, 45, 1, '#a81f3a'); rect(ctx, 10, 37 + land, 45, 1, '#a81f3a');
  };
}
