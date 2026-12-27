import { cycleInfo } from './cycle.js';

export const ENERGY = ['Empty', 'Low', 'Getting by', 'Good'];
export const TINGLE = ['None', 'A little', 'A lot', 'Hard to use my hands'];
export const SENSES = ['Not at all', 'A little', 'Sharp', 'Painful'];

/** A reading that has to go through the check instead of quietly into the diary. The lines are the ones triage uses. */
export const needsCheck = (tempC, feverC = 37.5) => tempC != null && (tempC < 36 || tempC >= Math.min(feverC, 38));

/** One check-in per day: a later one replaces the answers it gives and keeps the others. */
export function mergeDay(log, date, answers, make) {
  const given = Object.fromEntries(Object.entries(answers).filter(([, v]) => v != null));
  const old = log.find((e) => e.type === 'day' && e.date === date);
  if (!Object.keys(given).length) return log;
  return old ? log.map((e) => (e === old ? { ...e, ...given } : e)) : [...log, make({ type: 'day', date, ...given })];
}

const worst = (list) => (list.length ? Math.max(...list) : null);
/** What was written down, by day of the cycle. Days with nothing recorded stay null; nothing is guessed. */
export function byCycleDay(profile, log) {
  const n = profile.cycle ?? 14, cells = Array.from({ length: n }, (_, day) => ({ day, energy: [], tingle: [], sense: [], temp: [] }));
  for (const e of log) {
    const c = cycleInfo(profile, e.date); if (!c || c.assumed) continue;
    const cell = cells[c.day]; if (!cell) continue;
    if (e.type === 'day') { if (e.energy != null) cell.energy.push(e.energy); if (e.tingle != null) cell.tingle.push(e.tingle); }
    if (e.type === 'cold') cell.sense.push(e.sense);
    if (e.tempC != null) cell.temp.push(e.tempC);
  }
  return cells.map((c) => ({ day: c.day, energy: c.energy.length ? Math.min(...c.energy) : null, tingle: worst(c.tingle), sense: worst(c.sense), temp: worst(c.temp), count: Math.max(c.energy.length, c.tingle.length, c.sense.length, c.temp.length) }));
}

const list = (days) => { const d = [...new Set(days)].sort((a, b) => a - b); return d.length < 2 ? `day ${d[0]}` : `days ${d.slice(0, -1).join(', ')} and ${d.at(-1)}`; };
/** Questions worth asking, each one built from something the person wrote down. Never an answer. */
export function suggestQuestions(profile, log) {
  const out = [], day = (e) => { const c = cycleInfo(profile, e.date); return c && !c.assumed ? c.day : null; };
  const when = (es) => { const d = es.map(day).filter((x) => x != null); return d.length ? ` on ${list(d)} after treatment` : ''; };
  const cold = log.filter((e) => e.type === 'cold' && e.sense >= 2), tingle = log.filter((e) => e.type === 'day' && e.tingle >= 2), low = log.filter((e) => e.type === 'day' && e.energy === 0);
  if (cold.length) out.push({ id: 'cold', text: `Cold hurt${when(cold)}. How long should I expect that to last, and when should I tell you?` });
  if (tingle.length) out.push({ id: 'tingle', text: `I had a lot of tingling or numbness${when(tingle)}. Does this change anything about my treatment?` });
  if (low.length) out.push({ id: 'energy', text: `I had no energy at all${when(low)}. Could something treatable be behind it?` });
  if (log.some((e) => e.type === 'check' && ['call', 'emergency'].includes(e.result))) out.push({ id: 'check', text: 'I had signs that meant calling you. What should I do if it happens at night?' });
  if (profile.flags?.infection) out.push({ id: 'infection', text: 'When in my cycle am I most at risk of infection?' });
  if (!profile.phone) out.push({ id: 'phone', text: 'Which number do I call at night and at weekends?' });
  out.push({ id: 'weather', text: 'What should I do if snow or ice stops me from getting to treatment?' });
  return out;
}
