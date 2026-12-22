import test from 'node:test';
import assert from 'node:assert/strict';
import { cycleInfo, addDays, daysBetween } from '../src/lib/cycle.js';
import { windChill, parseForecast, nowIndex } from '../src/lib/weather.js';
import { assess } from '../src/lib/caution.js';
import { personalLines } from '../src/lib/learn.js';
import { findWindows } from '../src/lib/outing.js';
import { wearList, avoidList } from '../src/lib/wear.js';
import { yarnFor, scarfDays, writtenPattern } from '../src/lib/scarf.js';

const hour = (o = {}) => ({ time: '2026-12-22T12:00', temp: 4, feels: 4, chill: 4, wind: 5, precip: 0, snow: 0, code: 1, uv: 0, light: true, kind: 'dry', slippery: false, ...o });
const person = (flags = {}, o = {}) => ({ flags, lastTreatment: '2026-12-20', cycle: 14, coldDays: 5, lineIn: 10, lineOut: 0, ...o });

test('dates survive daylight saving and year ends', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2);
});

test('cycle: treatment day is day 0, the cold window ends after day 5', () => {
  const p = person({ cold: true });
  assert.equal(cycleInfo(p, '2026-12-20').day, 0);
  assert.equal(cycleInfo(p, '2026-12-25').inColdWindow, true);
  assert.equal(cycleInfo(p, '2026-12-26').inColdWindow, false);
  assert.equal(cycleInfo(p, '2026-12-22').next, '2027-01-03');
  assert.equal(cycleInfo(p, '2027-01-03').assumed, true);
  assert.equal(cycleInfo({ flags: {} }, '2026-12-22'), null);
});

test('no cold window without cold sensitivity, or before treatment', () => {
  assert.equal(cycleInfo(person({}), '2026-12-21').inColdWindow, false);
  assert.equal(cycleInfo(person({ cold: true }), '2026-12-09'), null);
  assert.equal(cycleInfo(person({ cold: true }, { treatments: ['2026-12-01'] }), '2026-12-09').day, 8);
});

test('wind chill matches the published example: 0°F and 15 mph is −19°F', () => {
  const f = windChill((0 - 32) * 5 / 9, 15 * 1.609344) * 9 / 5 + 32;
  assert.equal(Math.round(f), -19);
  assert.equal(windChill(20, 30), 20);
});

test('caution: same weather, different answer by day and person', () => {
  const day2 = hour(), day9 = hour({ time: '2026-12-29T12:00' });
  assert.equal(assess(day2, person({ cold: true })).level, 3);
  assert.equal(assess(day9, person({ cold: true })).level, 1);
  assert.equal(assess(day2, person({})).level, 1);
  assert.equal(assess(hour({ feels: 18 }), person({ cold: true })).level, 0);
});

test('caution: ice is worse when a fall matters more', () => {
  const ice = hour({ kind: 'ice', slippery: true, temp: -1, feels: 8 });
  assert.equal(assess(ice, person({})).level, 2);
  assert.equal(assess(ice, person({ bruise: true })).level, 3);
});

test('caution: extreme wind chill is level 3 for everyone', () => {
  assert.equal(assess(hour({ temp: -18, chill: -28, feels: -28 }), person({})).level, 3);
});

test('the diary can raise a line but never lower it', () => {
  const p = person({ cold: true });
  const cold = (date, feels, sense) => ({ type: 'cold', where: 'outside', date, feels, sense });
  assert.equal(personalLines(p, [cold('2026-12-21', 12, 2)]).lineIn, 14);
  assert.equal(personalLines(p, [cold('2026-12-21', -8, 0), cold('2026-12-21', -8, 3)]).lineIn, 10);
  assert.equal(personalLines(p, [cold('2026-12-29', 5, 3)]).lineOut, 7);
  assert.equal(personalLines(p, [cold('2026-12-21', 30, 3)]).lineIn, 18);
});

test('outing picks the gentlest window, inside daytime, without overlaps', () => {
  const hours = Array.from({ length: 24 }, (_, i) => hour({ time: `2026-12-29T${String(i).padStart(2, '0')}:00`, feels: i === 3 ? 25 : i === 13 ? 12 : 3 }));
  const w = findWindows(hours, 0, 60, person({}), undefined);
  assert.equal(w[0].start, '2026-12-29T13:00');
  const two = findWindows(hours, 0, 120, person({}), undefined);
  assert.ok(Math.abs(two[0].index - two[1].index) >= 2);
  assert.deepEqual(findWindows(hours, 21, 60, person({}), undefined), []);
});

test('clothes follow the person', () => {
  const s = wearList(hour(), person({ cold: true })).find((i) => i.slot === 'scarf');
  assert.match(s.name, /nose and mouth/);
  assert.ok(wearList(hour({ feels: 20 }), person({ hair: true }, { lastTreatment: '' })).some((i) => i.slot === 'hat'));
  assert.ok(avoidList({ flags: { numb: true } }, null).some((a) => /burn/.test(a.text)));
});

test('scarf bands and pattern rows add up', () => {
  assert.equal(yarnFor(-40).name, 'Midnight');
  assert.equal(yarnFor(0).name, 'Snowdrop');
  assert.equal(yarnFor(30).name, 'Mitten red');
  const rows = scarfDays([{ date: '2026-12-20', low: -2 }, { date: '2026-12-21', low: -3 }, { date: '2026-12-23', low: 1 }], '2026-12-22', person({}));
  assert.equal(rows.length, 2);
  assert.equal(rows[0].treatment, true);
  assert.match(writtenPattern(rows, (t) => `${t}°`), /Rows 5–8: Ice/);
});

test('forecast parsing marks snow and finds the current hour at the place', () => {
  const n = 3, f = parseForecast({
    utc_offset_seconds: 7200,
    hourly: { time: ['2026-12-22T12:00', '2026-12-22T13:00', '2026-12-22T14:00'], temperature_2m: [0, 0, null], apparent_temperature: [-3, -3, null], wind_speed_10m: Array(n).fill(9), precipitation: [0, 1, 0], snowfall: [0, 0.7, 0], weather_code: [1, 73, 0], uv_index: [0, 0, 0], is_day: [1, 1, 1] },
    daily: { time: ['2026-12-22'], apparent_temperature_min: [-5] },
  });
  assert.equal(f.hours.length, 2);
  assert.equal(f.hours[1].kind, 'snow');
  assert.equal(nowIndex(f, Date.UTC(2026, 11, 22, 11, 20)), 1);
});
