// Dates are plain 'YYYY-MM-DD' strings, counted in UTC so daylight saving never shifts a day.
const DAY = 86400000;
const toUtc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };

export const addDays = (iso, n) => new Date(toUtc(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((toUtc(b) - toUtc(a)) / DAY);
export const localToday = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * `treatments` holds every treatment date entered so far, so past days keep their own cycle.
 * Where a date sits in the treatment cycle. Day 0 is treatment day.
 * `assumed` is true once a whole cycle has passed since the last treatment the person entered.
 */
export function cycleInfo(profile, date) {
  const { lastTreatment, treatments = [], cycle = 14, coldDays = 5 } = profile;
  const start = [...treatments, lastTreatment].filter((d) => d && d <= date).sort().at(-1);
  if (!start) return null;
  const since = daysBetween(start, date);
  const day = since % cycle;
  return {
    day,
    length: cycle,
    assumed: since >= cycle,
    inColdWindow: Boolean(profile.flags?.cold) && day <= coldDays,
    next: addDays(date, cycle - day),
  };
}
