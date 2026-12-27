import { blend, cell, ellipse, FLAKE, HEART, lettering, letteringWidth, motif, rand, rect, taper, wordmark } from './draw.js';

const SKIES = {
  day: { sky: ['#2f62c4', '#5b93e0', '#9cc7f0', '#f7c9cf'], far: '#8fb0e0', mid: '#5f86c9', near: '#eaf2fb', shade: '#c3d7ef', pine: '#1c5a55', pine2: '#124540', disc: '#ffd9a0' },
  dusk: { sky: ['#2b2a78', '#6a4aa5', '#d96a8f', '#f8b27a'], far: '#7a5cae', mid: '#4d3f92', near: '#d9d4f2', shade: '#aaa2dc', pine: '#1b4457', pine2: '#123243', disc: '#ffe0a3' },
  night: { sky: ['#12143f', '#1d2465', '#31408f', '#5a63b4'], far: '#33418d', mid: '#26306f', near: '#b9c6ee', shade: '#8898d2', pine: '#123c47', pine2: '#0c2b36', disc: '#f4eccb' },
};

/** `light` is the forecast's own daylight flag, so a polar noon is dusk and a bright evening is dusk. */
export function timeOfDay(hour, light) {
  if (light === true) return hour < 8 || hour >= 16 ? 'dusk' : 'day';
  if (light === false) return hour >= 8 && hour < 17 ? 'dusk' : 'night';
  return hour >= 9 && hour < 15 ? 'day' : (hour >= 7 && hour < 9) || (hour >= 15 && hour < 18) ? 'dusk' : 'night';
}

const ridge = (x, a, b, c) => Math.sin(x * a + c) * 0.5 + Math.sin(x * b + c * 2.3) * 0.32 + Math.sin(x * a * 2.7 + c) * 0.18;

function pine(ctx, x, base, h, p) {
  rect(ctx, x, base - 2, 1, 3, '#5b3a2c');
  const tiers = 3, th = Math.ceil(h / tiers) + 1;
  for (let i = 0; i < tiers; i++) {
    const w = h * (0.32 + i * 0.17), y = base - h + i * (th - 1) - 1;
    taper(ctx, x + 0.5, y, th, 1, w, p.pine, true);
    rect(ctx, x + 1, y + 2, Math.max(0, w / 2 - 2), 1, p.pine2);
    rect(ctx, x - w / 4, y + th - 2, w / 4, 1, p.near);
  }
}

function cabin(ctx, x, y, s, p, frame, lit, short) {
  const w = 17 * s, h = 9 * s;
  rect(ctx, x, y - h, w, h, '#b23a2e');
  for (let i = 2; i < h; i += 3) rect(ctx, x, y - h + i, w, 1, '#98301f');
  taper(ctx, x + w / 2, y - h - 7 * s, 7 * s, w * 0.35, w + 5, p.near);
  taper(ctx, x + w / 2, y - h - 1, 1, w + 5, w + 5, p.shade);
  rect(ctx, x + w * 0.72, y - h - 9 * s, 3, 5 * s, '#7c4437');
  const glow = lit ? (frame % 16 < 2 ? '#ffd27a' : '#ffc14a') : '#cfe4f7';
  for (const wx of [0.14, 0.66]) { rect(ctx, x + w * wx, y - h + 2 * s, 4 * s, 3 * s, glow); rect(ctx, x + w * wx + 2 * s - 1, y - h + 2 * s, 1, 3 * s, '#7c2a20'); }
  rect(ctx, x + w * 0.43, y - 6 * s, 3 * s, 6 * s, '#4a2a3f');
  for (let i = 0; i < 6; i++) { // smoke
    const t = (frame * 0.35 + i * 4) % 24;
    if (short && t > 7) continue; // stay clear of the big number
    ellipse(ctx, x + w * 0.76 + Math.sin(t * 0.4 + i) * 1.6 + t * 0.25, y - h - 9 * s - t, 0.6 + t * 0.07, 0.6 + t * 0.06, p.shade);
  }
}

/** The Nordic band along the bottom hem. */
function hem(ctx, cols, y, rows) {
  rect(ctx, 0, y, cols, rows - y, '#a81f3a');
  for (let x = 0; x < cols; x++) { if (x % 2) cell(ctx, x, y, '#fbfcff'); if ((x >> 1) % 2) cell(ctx, x, y + 2, '#f6b9c1'); }
  const start = Math.round((cols % 14) / 2) - 14;
  for (let x = start, i = 0; x < cols; x += 14, i++) { motif(ctx, x + 1, y + 4, '#fbfcff', FLAKE); motif(ctx, x + 9, y + 5, '#f6b9c1', HEART); }
  for (let x = 0; x < cols; x++) if ((x >> 1) % 2) cell(ctx, x, y + 12, '#f6b9c1');
}

/** A cached backdrop plus the things that move. */
export function makeScene(get) {
  let key = '', back = null, land = null;
  return ({ ctx, cols, rows, frame, still }) => {
    const o = get(); // { time, big, snow, wind, lit, hem }
    const p = SKIES[o.time];
    const hemY = o.hem === false ? rows : rows - 14;
    const wide = cols > 90;
    const ground = hemY - Math.round(rows * (wide ? 0.13 : 0.09));
    const nearY = (x) => Math.round(ground + ridge(x, 0.045, 0.08, 2) * 3);
    const dx = Math.round(cols * (wide ? (o.big ? 0.53 : 0.86) : o.big ? 0.1 : 0.82)), dy = Math.round(rows * (o.big ? (wide ? 0.46 : 0.52) : wide ? 0.17 : o.word ? 0.13 : 0.26));
    const k = [cols, rows, o.time, o.hem, Boolean(o.big)].join();
    if (k !== key) {
      key = k;
      back = Object.assign(document.createElement('canvas'), { width: cols, height: rows });
      land = Object.assign(document.createElement('canvas'), { width: cols, height: rows });
      const b = back.getContext('2d'), l = land.getContext('2d');
      blend(b, cols, 0, ground, p.sky);
      if (o.time === 'night') for (let i = 0; i < cols * 0.5; i++) cell(b, rand(i) * cols, rand(i + 99) * ground * 0.7, i % 3 ? '#8f9ae0' : '#fbfcff');
      ellipse(b, dx, dy, wide ? 7 : 5, wide ? 7.5 : 5.5, p.disc);
      if (o.time === 'night') ellipse(b, dx + 3, dy - 2, wide ? 6 : 4, wide ? 6.5 : 4.5, p.sky[0]);
      for (let x = 0; x < cols; x++) {
        const f = Math.round(ground - rows * 0.17 - ridge(x, 0.06, 0.13, 1) * rows * 0.08);
        rect(l, x, f, 1, rows, p.far);
        if (f < ground - rows * 0.19) rect(l, x, f, 1, 2 + rand(x) * 2, p.near);
        rect(l, x, ground - rows * 0.07 - ridge(x, 0.05, 0.09, 4) * rows * 0.045, 1, rows, p.mid);
      }
      for (let i = 0; i < cols / 5; i++) { const x = rand(i + 5) * cols; pine(l, x, ground - rows * 0.03 + rand(i) * 3, 7 + rand(i + 40) * 5, { ...p, near: p.far }); }
      for (let x = 0; x < cols; x++) { rect(l, x, nearY(x), 1, rows, p.near); if (rand(x * 3) > 0.45) rect(l, x, nearY(x) + 3 + rand(x) * 7, 2, 1, p.shade); }
      const H = Math.round(rows * 0.2);
      if (!o.empty) for (const [fx, s] of wide ? [[0.03, 1], [0.08, 0.75], [0.6, 0.7], [0.93, 1.1], [0.985, 0.8]] : [[0.05, 0.75], [0.93, 0.9]]) pine(l, Math.round(cols * fx), nearY(cols * fx) + 3, Math.round(H * s), p);
      if (o.hem !== false) hem(l, cols, hemY, rows);
    }
    ctx.drawImage(back, 0, 0);
    if (o.big) {
      // `clear` stitches on the left are under the label. The whole number, minus sign included, must fit beside it.
      const room = cols * 0.95 - (o.clear ?? 0) - 2;
      let size = Math.min(Math.round(rows * (o.clear ? 0.42 : 0.36)), Math.round(cols / (wide ? 2.9 : 2)));
      while (size > 8 && letteringWidth(o.big, size) > room) size--;
      const x = wide ? cols * 0.95 : cols / 2, y = o.clear ? 0 : rows * 0.09;
      lettering(ctx, o.big, x + 1, y + 1, size, p.sky[0], wide ? 'right' : 'center');
      lettering(ctx, o.big, x, y, size, '#fbfcff', wide ? 'right' : 'center');
    }
    ctx.drawImage(land, 0, 0);
    if (o.word) {
      const room = cols * (wide ? o.wordWidth ?? 0.5 : 0.88);
      let size = Math.round(rows * 0.5);
      while (size > 8 && letteringWidth(o.word, size, 'display') > room) size--;
      const w = letteringWidth(o.word, size, 'display');
      const x = Math.round(o.center || !wide ? (cols - w) / 2 : cols * 0.055), y = Math.round(ground * (o.wordAt ?? (wide ? 0.44 : 0.4)) - size * 0.6);
      wordmark(ctx, o.word, x, y, size, '#fbfcff', p.sky[0], still ? 999 : frame * 1.6);
    }
    const cx = Math.round(cols * (wide ? 0.7 : 0.52));
    if (!o.empty) cabin(ctx, cx, nearY(cx) + 3, Math.max(0.8, Math.min(1.35, rows * 0.0145)), p, frame, o.time !== 'day' || o.lit, Boolean(o.big) || Boolean(o.word && !wide));
    if (o.snow) {
      const count = Math.round(cols * rows * 0.011 * o.snow), drift = (o.wind ?? 10) / 60;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < count; i++) {
        const speed = 0.35 + rand(i + 7) * 0.5, y = (rand(i) * hemY + frame * speed) % hemY;
        const x = (((rand(i + 31) * cols + frame * speed * drift * 2 + Math.sin(frame * 0.08 + i) * 1.5) % cols) + cols) % cols;
        ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
      }
    }
  };
}
