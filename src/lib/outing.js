import { assess } from './caution.js';

/**
 * Gentlest times to be outside for `minutes`, between 07:00 and 21:00.
 * Order: lowest worst-hour level, then warmest, then soonest. Alternatives start at least three hours apart.
 */
export function findWindows(hours, from, minutes, profile, lines, count = 3) {
  const need = Math.max(1, Math.ceil(minutes / 60));
  const found = [];
  for (let i = from; i + need <= hours.length; i++) {
    const span = hours.slice(i, i + need);
    const first = +span[0].time.slice(11, 13), last = +span.at(-1).time.slice(11, 13);
    if (first < 7 || last > 20 || span[0].time.slice(0, 10) !== span.at(-1).time.slice(0, 10)) continue;
    const marks = span.map((h) => assess(h, profile, lines));
    const worst = marks.reduce((a, b) => (b.level > a.level ? b : a));
    found.push({ index: i, need, start: span[0].time, level: worst.level, reasons: worst.reasons, hour: span.reduce((a, b) => (b.feels < a.feels ? b : a)), feels: Math.min(...span.map((h) => h.feels)) });
  }
  found.sort((a, b) => a.level - b.level || b.feels - a.feels || a.index - b.index);
  const picked = [];
  for (const w of found) {
    if (picked.every((p) => Math.abs(p.index - w.index) >= Math.max(3, need))) picked.push(w);
    if (picked.length === count) break;
  }
  return picked;
}
