import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, cycleInfo } from '../src/lib/cycle.js';
import { calendarFile, daysAhead } from '../src/lib/plan.js';
import { findWindows } from '../src/lib/outing.js';
import { personalLines } from '../src/lib/learn.js';
import { byCycleDay, mergeDay, needsCheck, suggestQuestions } from '../src/lib/diary.js';
import { tripState } from '../src/lib/trip.js';
import { decodeHelp, encodeHelp } from '../src/lib/helplink.js';
import { RESULTS, triage } from '../src/lib/check.js';
import { SOURCES } from '../src/lib/sources.js';
import { SHELF, TASKS, TELL } from '../src/lib/kit.js';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
mem.set('mitten.v1', JSON.stringify({ ready: true, example: false, profile: { flags: { cold: true }, lastTreatment: '2026-12-20', place: { name: 'A', lat: 1, lon: 2 } }, log: [{ id: 'x', at: '', type: 'cold', date: '2026-12-21', sense: 2, where: 'outside', feels: 12 }], house: { tap: true } }));
const store = await import('../src/lib/store.js');

const hour = (time, o = {}) => ({ time, temp: 4, feels: 4, chill: 4, wind: 5, precip: 0, snow: 0, code: 1, uv: 0, light: true, kind: 'dry', slippery: false, ...o });
const hoursFrom = (date, days, f = () => ({})) => Array.from({ length: days * 24 }, (_, i) => hour(`${addDays(date, Math.floor(i / 24))}T${String(i % 24).padStart(2, '0')}:00`, f(i)));
const person = { flags: { cold: true }, lastTreatment: '2026-12-28', treatments: [], cycle: 14, coldDays: 5, lineIn: 10, lineOut: 0 };

test('what an older version saved still opens, with the new parts empty', () => {
  assert.equal(store.state.log.length, 1); assert.equal(store.state.house.tap, true);
  assert.deepEqual([store.state.events, store.state.questions, store.state.trip], [[], [], null]);
});

test('days ahead run across the new year and pick the gentlest daytime hour', () => {
  const hours = hoursFrom('2026-12-29', 14, (i) => ({ feels: i % 24 === 13 ? 9 : 3 }));
  const d = daysAhead({ hours }, 10, '2026-12-29', person);
  assert.equal(d.length, 14); assert.equal(d[3].date, '2027-01-01'); assert.equal(d[3].best.time, '2027-01-01T13:00');
  assert.equal(d[0].cycle.day, 1); assert.equal(d[0].level, 3); assert.ok(d[8].level < 3);
  assert.equal(d[4].rough, false); assert.equal(d[5].rough, true); assert.ok(d[13].treatment);
});
test('days ahead late in the evening do not count hours that have passed', () => {
  const d = daysAhead({ hours: hoursFrom('2026-12-29', 2) }, 22, '2026-12-29', person);
  assert.equal(d[0].over, true); assert.ok(d[0].best.time >= '2026-12-29T22:00');
});
test('outings still look at three days only', () => {
  const hours = hoursFrom('2026-12-29', 14, (i) => ({ feels: i > 24 * 5 ? 20 : 2 }));
  assert.ok(findWindows(hours, 0, 60, person).every((w) => w.start < '2027-01-01'));
});

test('calendar file: right dates, escaped text, short lines', () => {
  const ics = calendarFile([{ id: 'a', kind: 'visit', date: '2026-12-31', time: '14:30', text: 'Clinic, room 4; bring списък с въпроси и всички документи за прегледа\nBEGIN:VEVENT' }], person, '2026-12-29', new Date(0));
  assert.match(ics, /DTSTART:20261231T143000\r\nDTEND:20261231T153000/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270111/); assert.match(ics, /Clinic\\, room 4\\; /);
  assert.equal(ics.match(/^BEGIN:VEVENT/gm).length, 3);
  for (const l of ics.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75);
});

test('a worrying temperature never goes quietly into the diary', () => {
  for (const feverC of [37, 37.5, 38]) for (let t = 340; t <= 420; t++) {
    const tempC = t / 10, r = triage({ tempC }, { feverC }).result;
    assert.equal(needsCheck(tempC, feverC), RESULTS[r].rank >= 2, `${tempC} at ${feverC}`);
  }
  assert.equal(needsCheck(null), false);
});
test('a second check-in on the same day adds to the first', () => {
  let log = mergeDay([], '2026-12-29', { energy: 2, tingle: null }, (e) => e);
  log = mergeDay(log, '2026-12-29', { energy: null, tingle: 1 }, (e) => e);
  assert.deepEqual(log, [{ type: 'day', date: '2026-12-29', energy: 2, tingle: 1 }]);
  assert.equal(mergeDay(log, '2026-12-30', { energy: null }, (e) => e), log);
});
test('a check-in never moves a cold line', () => {
  const good = Array.from({ length: 9 }, (_, i) => ({ type: 'day', date: addDays('2026-12-28', i), energy: 3, tingle: 0, tempC: 36.6 }));
  assert.deepEqual(personalLines(person, good), personalLines(person, []));
});
test('the cycle picture keeps the worst of each day and guesses nothing', () => {
  const p = { ...person, treatments: ['2026-12-14', '2026-12-28'] };
  const c = byCycleDay(p, [{ type: 'day', date: '2026-12-16', energy: 2, tingle: 1 }, { type: 'day', date: '2026-12-30', energy: 1, tingle: 3 }, { type: 'cold', date: '2026-12-30', sense: 2 }, { type: 'day', date: '2027-02-20', energy: 0 }]);
  assert.deepEqual(c[2], { day: 2, energy: 1, tingle: 3, sense: 2, temp: null, count: 2 });
  assert.ok(c.filter((x) => x.day !== 2).every((x) => x.count === 0 && x.energy === null));
  assert.match(suggestQuestions(p, [{ type: 'cold', date: '2026-12-30', sense: 2 }, { type: 'cold', date: '2026-12-29', sense: 3 }])[0].text, /days 1 and 2 after/);
});

test('an outing survives a reload and a changed clock', () => {
  const t = { start: 1e12, minutes: 30 }, m = 60000, kept = JSON.parse(JSON.stringify(t));
  assert.equal(tripState(kept, 1e12 + 5 * m).phase, 'out'); assert.equal(tripState(kept, 1e12 + 15 * m).phase, 'back');
  assert.equal(tripState(kept, 1e12 + 30 * m).phase, 'over'); assert.equal(tripState(kept, 1e12 + 600 * m).left, 0);
  assert.equal(tripState(kept, 1e12 - 50 * m).progress, 0);
});

test('a help link carries its content, in any alphabet', () => {
  const page = { date: '2026-12-29', name: 'Мария 🧣', note: 'Ключът е у съседа', tasks: ['shop', 'snow'], tell: ['cold'] };
  assert.deepEqual(decodeHelp(encodeHelp(page)), page);
});
test('a broken or hostile help link shows nothing it should not', () => {
  const make = (o) => btoa(typeof o === 'string' ? o : JSON.stringify(o)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  for (const bad of ['', '%', 'abc', '<script>', 'A'.repeat(3000), make('null'), make('[]'), make({ v: 2, d: '2026-12-29', t: ['shop'] }), make({ v: 1, d: 'x', t: ['shop'] }), make({ v: 1, d: '2026-12-29', t: ['pay'] }), null, undefined]) assert.equal(decodeHelp(bad), null);
  const p = decodeHelp(make({ v: 1, d: '2026-12-29', n: 'x'.repeat(900), m: { a: 1 }, t: ['shop', 'evil', '__proto__'], k: 'cold', phone: '123', url: 'javascript:1' }));
  assert.deepEqual(p, { date: '2026-12-29', name: 'x'.repeat(40), note: '', tasks: ['shop'], tell: [] });
});

test('a saved copy comes back whole, and anything else is refused', () => {
  const before = JSON.stringify(store.state), copy = store.backup();
  for (const bad of ['', '{}', 'null', '{"app":"mitten"}', '{"app":"mitten","state":{"ready":true,"profile":{}}}']) assert.equal(store.restore(bad), false);
  assert.equal(JSON.stringify(store.state), before);
  assert.equal(store.restore(copy), true); assert.equal(store.state.log.length, 1); assert.equal(store.state.profile.lastTreatment, '2026-12-20');
  const evil = JSON.parse(copy); evil.state.log.push({ type: 'cold', date: '2026-12-21', sense: '<img>' }, { type: 'check', date: '2026-12-21', result: 'nope', signs: [] }, 5); evil.state.profile.feverC = 41;
  assert.equal(store.restore(JSON.stringify(evil)), true); assert.equal(store.state.log.length, 1); assert.ok(store.state.profile.feverC <= 38);
});
test('every source named in a list exists', () => { for (const x of [...TASKS, ...TELL, ...SHELF]) if (x.source) assert.ok(SOURCES[x.source], x.id); });
test('the example has something to show in every new place', () => {
  store.startExample('2026-12-29'); const s = store.state;
  assert.ok(byCycleDay(s.profile, s.log).filter((c) => c.count).length >= 8); assert.ok(s.events.length && cycleInfo(s.profile, '2026-12-29').day === 2);
  assert.equal(mem.get('mitten.v1').includes('Example town'), false);
});
