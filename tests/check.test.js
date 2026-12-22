import test from 'node:test';
import assert from 'node:assert/strict';
import { triage, emergencyNumber, phoneScript, FEELINGS, RESULTS } from '../src/lib/check.js';

const r = (a, c) => triage(a, c).result;

test('fever thresholds', () => {
  assert.equal(r({ tempC: 38 }), 'call');
  assert.equal(r({ tempC: 37.5 }), 'call');
  assert.equal(r({ tempC: 37.4 }), 'fine');
  assert.equal(r({ tempC: 37.7 }, { feverC: 38 }), 'fine');
  assert.equal(r({ tempC: 38 }, { feverC: 39 }), 'call', 'a personal number can never hide a 38°C fever');
});

test('low temperatures', () => {
  assert.equal(r({ tempC: 35.5 }), 'call');
  assert.equal(r({ tempC: 34.9 }), 'emergency');
});

test('shivering is a possible fever until measured', () => {
  assert.equal(r({ feelings: ['shiver'] }), 'call');
  assert.equal(r({ feelings: ['shiver'], tempC: 36.8 }), 'warm');
  assert.equal(r({ feelings: ['shiver', 'unwell'], tempC: 36.8 }), 'call');
});

test('an emergency sign always wins', () => {
  for (const f of FEELINGS) assert.equal(r({ emergency: ['breath'], feelings: [f.id], tempC: 36.8 }), 'emergency');
});

test('no single symptom is ever answered with "fine"', () => {
  for (const f of FEELINGS) for (const tempC of [null, 36.8]) assert.ok(RESULTS[r({ feelings: [f.id], tempC })].rank > 0, f.id);
});

test('adding a symptom never lowers the result', () => {
  const ids = FEELINGS.map((f) => f.id);
  for (const tempC of [null, 34, 35.5, 36.8, 37.6, 39]) for (const a of ids) for (const b of ids) {
    assert.ok(RESULTS[r({ feelings: [a, b], tempC })].rank >= RESULTS[r({ feelings: [a], tempC })].rank);
  }
});

test('phone script and numbers', () => {
  const s = phoneScript({ feelings: ['shiver'], tempC: 38.2 }, { cycle: { day: 9, assumed: false }, fmtTemp: (t) => `${t}°C` });
  assert.match(s, /9 days ago/); assert.match(s, /38.2°C/); assert.match(s, /shivering/);
  assert.equal(emergencyNumber('BG'), '112'); assert.equal(emergencyNumber('US'), '911'); assert.equal(emergencyNumber('XX'), null);
});
