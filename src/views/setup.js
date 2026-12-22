import { state, save, leaveExample } from '../lib/store.js';
import { searchPlace } from '../lib/weather.js';
import { localToday } from '../lib/cycle.js';
import { loadWeather } from '../context.js';
import { $, $$, esc, toUnit, fromUnit, toast } from '../ui.js';

export const title = 'My details';
const FLAGS = [
  ['cold', 'Cold hurts or tingles', 'Common after oxaliplatin'],
  ['numb', 'Numb or tingling hands or feet', 'Nerve side effects'],
  ['infection', 'Low blood counts, or on chemo now', 'Higher infection risk'],
  ['tired', 'Very tired or anemic', 'Low red blood cells'],
  ['bruise', 'Bruise or bleed easily', 'Low platelets'],
  ['hair', 'Hair loss', 'A colder head'],
  ['skin', 'Sore or dry skin', 'Hands, feet, or anywhere'],
];
let place = null;

export function render() {
  if (state.example) leaveExample();
  const p = state.profile; place = p.place;
  const n = (c) => Math.round(toUnit(c) * 10) / 10;
  return `<section class="band sky top"><div class="wrap narrow">
    <h1>Your details</h1>
    <p class="lead">Only the place is needed. You can change everything later.</p>
    <form id="form" class="tag form" novalidate>
      <fieldset><legend>Where are you?</legend>
        <div class="row stretch"><label class="grow">Town or city<input id="q" autocomplete="off" value="${esc(p.place?.name)}"></label><button type="button" class="btn blue" id="find">Find</button></div>
        <div id="places" role="group" aria-label="Matching places"></div>
        <p class="small">Your town goes to Open-Meteo to get the forecast. Nothing else leaves this device.</p>
      </fieldset>
      <fieldset><legend>What applies to you?</legend>
        <div class="ticks">${FLAGS.map(([id, a, b]) => `<label class="tick"><input type="checkbox" name="flag" value="${id}" ${p.flags[id] ? 'checked' : ''}><span><b>${a}</b><small>${b}</small></span></label>`).join('')}</div>
      </fieldset>
      <fieldset><legend>Your treatment</legend>
        <div class="grid2">
          <label>Last treatment day<input type="date" id="last" max="${localToday()}" value="${esc(p.lastTreatment)}"></label>
          <label>Days between treatments<input type="number" id="cycle" min="7" max="56" inputmode="numeric" value="${p.cycle}"></label>
        </div>
        <p class="small">Leave the date empty if you are not having treatment in cycles.</p>
      </fieldset>
      <fieldset><legend>Your care team</legend>
        <label>Phone number to call day or night<input type="tel" id="phone" autocomplete="off" value="${esc(p.phone)}"></label>
      </fieldset>
      <details><summary>Fine-tune the numbers</summary>
        <div class="grid2">
          <label>Units<select id="unit"><option ${p.unit === 'C' ? 'selected' : ''} value="C">°C, km/h</option><option ${p.unit === 'F' ? 'selected' : ''} value="F">°F, mph</option></select></label>
          <label>Call my team at this body temperature<input type="number" step="0.1" id="fever" value="${n(p.feverC)}"></label>
          <label>Days I avoid cold after treatment<input type="number" id="coldDays" min="0" max="20" value="${p.coldDays}"></label>
          <label>My cold line on those days (feels like)<input type="number" id="lineIn" value="${n(p.lineIn)}"></label>
          <label>My cold line on other days<input type="number" id="lineOut" value="${n(p.lineOut)}"></label>
        </div>
        <p class="small">Use the numbers your team gave you. The two cold lines are careful starting points chosen by Mitten, not medical limits. A fever of 38°C (100.4°F) always means call, whatever you enter here.</p>
      </details>
      <p id="err" class="error" role="alert"></p>
      <button class="btn red wide">Save and see today</button>
    </form></div></section>`;
}

export function mount(root, go) {
  const err = (t, el) => { $('#err').textContent = t; el?.focus(); };
  const find = async () => {
    const q = $('#q').value.trim(); if (q.length < 2) return err('Type the name of your town first.', $('#q'));
    err(''); $('#places').textContent = 'Looking…';
    try {
      const list = await searchPlace(q);
      if (!list.length) { $('#places').textContent = 'No town found with that name. Try the nearest larger one.'; return; }
      place = list[0];
      $('#places').innerHTML = list.map((r, i) => `<label class="pick"><input type="radio" name="place" value="${i}" ${i ? '' : 'checked'}><span><b>${esc(r.name)}</b> ${esc(r.region)}</span></label>`).join('');
      $$('[name=place]').forEach((r) => r.addEventListener('change', () => { place = list[r.value]; }));
    } catch { $('#places').textContent = 'Could not reach the place search. Check your connection and try again.'; }
  };
  $('#find').onclick = find;
  $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } });
  $('#q').addEventListener('input', () => { place = null; });
  $('#unit').addEventListener('change', (e) => {
    const ids = ['fever', 'lineIn', 'lineOut'], c = ids.map((i) => fromUnit(+$('#' + i).value));
    state.profile.unit = e.target.value; ids.forEach((i, k) => { $('#' + i).value = Math.round(toUnit(c[k]) * 10) / 10; });
  });
  $('#form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!place) { await find(); if (!place) return err('Pick your town so Mitten can read the forecast.', $('#q')); return err('Check that this is the right town, then save again.'); }
    const num = (id) => ($('#' + id).value === '' ? NaN : +$('#' + id).value), last = $('#last').value, cycle = num('cycle');
    if (last > localToday()) return err('The last treatment day cannot be in the future.', $('#last'));
    if (!(cycle >= 7 && cycle <= 56)) return err('Days between treatments should be from 7 to 56.', $('#cycle'));
    const fever = fromUnit(num('fever')); if (!(fever >= 37 && fever <= 38.05)) return err(`The body temperature should be from ${toUnit(37).toFixed(1)}° to ${toUnit(38).toFixed(1)}°.`, $('#fever'));
    const lineIn = fromUnit(num('lineIn')), lineOut = fromUnit(num('lineOut')), coldDays = num('coldDays');
    if (![lineIn, lineOut].every((v) => v >= -40 && v <= 30)) return err('Check the two cold lines.', $('#lineIn'));
    if (!(coldDays >= 0 && coldDays <= 20)) return err('Days to avoid cold should be from 0 to 20.', $('#coldDays'));
    const p = state.profile;
    Object.assign(p, { place, lastTreatment: last, cycle, coldDays, lineIn, lineOut, feverC: Math.min(38, fever), phone: $('#phone').value.trim(), unit: $('#unit').value, flags: Object.fromEntries($$('[name=flag]:checked').map((c) => [c.value, true])) });
    if (last) p.treatments = [...new Set([...p.treatments, last])].filter((d) => d <= last).sort();
    state.ready = true; save(); toast('Saved'); await loadWeather(); go('today');
  });
}
