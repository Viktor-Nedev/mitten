import { cycleInfo } from './cycle.js';

export const LEVELS = [
  { title: 'A gentle day to be out', short: 'Gentle' },
  { title: 'Wrap up, then go', short: 'Wrap up' },
  { title: 'Keep it short', short: 'Keep it short' },
  { title: 'Stay in if you can', short: 'Stay in' },
];

/** Starting lines, in °C feels-like. These are ours, chosen to be careful; no source gives a number. */
export const DEFAULT_LINES = { lineIn: 10, lineOut: 0 };

/**
 * How careful to be in one hour, 0 to 3, with every reason that contributed.
 * @param hour one entry of forecast.hours
 * @param lines { lineIn, lineOut } from learn.personalLines
 */
export function assess(hour, profile, lines = DEFAULT_LINES) {
  const f = profile.flags ?? {};
  const cyc = cycleInfo(profile, hour.time.slice(0, 10));
  const reasons = [];
  const add = (level, text, source) => reasons.push({ level, text, source });

  if (f.cold && cyc?.inColdWindow) {
    if (hour.feels <= lines.lineIn) add(3, `It is day ${cyc.day} after treatment, and it feels colder than your line for these days. Cold air can set off tingling or throat tightness.`, 'medline');
    else if (hour.feels <= lines.lineIn + 5) add(2, `It is day ${cyc.day} after treatment, and it feels only just above your line for these days.`, 'medline');
  } else if (f.cold && hour.feels <= lines.lineOut) {
    add(2, 'It feels colder than your line, even outside the most sensitive days.', 'macOx');
  }

  if (hour.temp < 0 && hour.chill <= -27) add(3, 'In this wind chill, bare skin can freeze in about 30 minutes.', 'nws');
  else if (hour.feels <= -10) add(2, 'It feels below −10°C (14°F). That is hard on anyone.', 'cdcWinter');
  else if (hour.feels <= 7) add(1, 'It is cold enough to need layers.', 'cdcWinter');

  if (f.numb && hour.temp < 0) add(2, 'It is freezing, and numb fingers or toes may not warn you about frostbite.', 'cdcWinter');

  if (hour.slippery) {
    const fall = f.numb || f.bruise || f.tired;
    if (hour.kind === 'ice') add(fall ? 3 : 2, 'Freezing rain means icy ground.', fall ? 'nciNerve' : null);
    else add(fall ? 2 : 1, fall ? 'The ground may be slippery, and a fall matters more right now.' : 'The ground may be slippery.', f.bruise ? 'nciBleeding' : fall ? 'nciNerve' : null);
  }
  if (hour.kind === 'storm') add(3, 'Thunderstorms are forecast.', null);
  if (hour.wind >= 60) add(3, 'The wind is strong enough to knock you off balance.', null);
  else if (f.hair && hour.wind >= 25 && hour.feels <= 10) add(1, 'It is windy, and a bare scalp feels wind and cold more.', 'macHair');
  if (f.tired && hour.feels <= 0) add(1, 'You are low on energy. Plan somewhere warm to sit down.', 'nciAnemia');

  reasons.sort((a, b) => b.level - a.level);
  return { level: reasons[0]?.level ?? 0, reasons, cycle: cyc };
}
