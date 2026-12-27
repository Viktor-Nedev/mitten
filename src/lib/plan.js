import { assess } from './caution.js';
import { addDays, cycleInfo } from './cycle.js';

/** Days further ahead than this are only a rough guess. */
export const SURE_DAYS = 5;
const hourOf = (h) => +h.time.slice(11, 13);

/**
 * One entry for each day ahead: the gentlest daytime hour, how careful to be then, and where the day sits in the cycle.
 * `from` is the index of the current hour, so today only counts what is left of it.
 */
export function daysAhead(forecast, from, today, profile, lines, count = 14) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const date = addDays(today, i);
    const hours = forecast.hours.filter((h, k) => k >= from && h.time.slice(0, 10) === date);
    if (!hours.length) continue;
    const day = hours.filter((h) => hourOf(h) >= 8 && hourOf(h) <= 19);
    const marks = (day.length ? day : hours).map((hour) => ({ hour, ...assess(hour, profile, lines) }));
    const best = marks.reduce((a, b) => (b.level < a.level || (b.level === a.level && b.hour.feels > a.hour.feels) ? b : a));
    const cycle = cycleInfo(profile, date), feels = marks.map((m) => m.hour.feels);
    out.push({ date, over: !day.length, best: best.hour, level: best.level, reasons: best.reasons, low: Math.min(...feels), high: Math.max(...feels), kind: worstKind(marks), cycle, treatment: cycle?.day === 0, rough: i >= SURE_DAYS });
  }
  return out;
}
const KINDS = ['ice', 'storm', 'snow', 'rain'];
function worstKind(marks) {
  for (const k of KINDS) if (marks.filter((m) => m.hour.kind === k).length >= (k === 'ice' || k === 'storm' ? 1 : 2)) return k;
  return marks.filter((m) => m.hour.code <= 2).length > marks.length / 2 ? 'sun' : 'cloud';
}

export const EVENT_KINDS = { visit: 'Appointment', scan: 'Scan or blood test', other: 'Something else' };
/** How the way there will feel at the time of an appointment. Null when the forecast does not reach that far. */
export function eventWeather(event, forecast, profile, lines) {
  const hour = forecast.hours.find((h) => h.time.slice(0, 13) === `${event.date}T${(event.time || '12:00').slice(0, 2)}`);
  return hour ? { hour, ...assess(hour, profile, lines) } : null;
}

const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const compact = (iso) => iso.replaceAll('-', '');
/** Lines in a calendar file may hold 75 bytes; longer ones continue after a space. */
function fold(line) {
  const out = []; let part = '', size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 73) { out.push(part); part = ' '; size = 1; }
    part += ch; size += n;
  }
  return [...out, part].join('\r\n');
}
/** A calendar file with appointments, the next expected treatment and the cold-sensitive days after it. */
export function calendarFile(events, profile, today, stamp = new Date()) {
  const at = stamp.toISOString().replace(/[-:]|\.\d+/g, '');
  const item = (uid, start, end, title, note) => ['BEGIN:VEVENT', `UID:${uid}@mitten`, `DTSTAMP:${at}`, start, end, `SUMMARY:${icsText(title)}`, ...(note ? [`DESCRIPTION:${icsText(note)}`] : []), 'END:VEVENT'];
  const allDay = (a, b) => [`DTSTART;VALUE=DATE:${compact(a)}`, `DTEND;VALUE=DATE:${compact(b)}`];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mitten//EN', 'CALSCALE:GREGORIAN'];
  for (const e of events) {
    if (e.time) {
      const [h, m] = e.time.split(':').map(Number), end = h >= 23 ? '235900' : `${String(h + 1).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
      lines.push(...item(e.id, `DTSTART:${compact(e.date)}T${e.time.replace(':', '')}00`, `DTEND:${compact(e.date)}T${end}`, e.text || EVENT_KINDS[e.kind]));
    } else lines.push(...item(e.id, ...allDay(e.date, addDays(e.date, 1)), e.text || EVENT_KINDS[e.kind]));
  }
  const c = cycleInfo(profile, today);
  if (c) {
    lines.push(...item(`treatment-${c.next}`, ...allDay(c.next, addDays(c.next, 1)), 'Treatment expected', 'Worked out from the last treatment day. Check the date with your team.'));
    if (profile.flags?.cold) lines.push(...item(`cold-${c.next}`, ...allDay(addDays(c.next, 1), addDays(c.next, (profile.coldDays ?? 5) + 1)), 'Cold-sensitive days', 'Warm drinks, mittens for the fridge, scarf over the mouth.'));
  }
  return [...lines, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
