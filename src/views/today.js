import { state, save, addLog, removeLog, checkIn, stamp } from '../lib/store.js';
import { assess, LEVELS } from '../lib/caution.js';
import { addDays } from '../lib/cycle.js';
import { describe } from '../lib/weather.js';
import { calendarFile, daysAhead, EVENT_KINDS, eventWeather } from '../lib/plan.js';
import { ENERGY, needsCheck, SENSES, TINGLE } from '../lib/diary.js';
import { Surface } from '../knit/renderer.js';
import { makeScene, timeOfDay } from '../knit/scene.js';
import { HOURS, PATCH, paintHours, paintPatch, paintSky, SKY_ICON } from '../knit/chart.js';
import { paintTrim, TRIM_ROWS } from '../knit/trim.js';
import { live, now } from '../context.js';
import { $, $$, bodyTemp, clock, deg, download, esc, fromUnit, shortDate, src, toast, toUnit, trims } from '../ui.js';
import { prefill } from './check.js';

export const title = 'Today';
let preview = null, picked = null;
export const resetPreview = () => { preview = null; picked = null; };

const onDay = (profile, date, day) => ({ ...profile, treatments: [], lastTreatment: addDays(date, -day) });
const speed = (kmh) => (state.profile.unit === 'F' ? `${Math.round(kmh / 1.609)} mph` : `${Math.round(kmh)} km/h`);
const weekday = (iso, len = 'short') => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: len, timeZone: 'UTC' });

export function weatherProblem() {
  return `<section class="band sky top"><div class="wrap narrow"><div class="tag"><h1>No forecast right now</h1><p>Mitten could not reach the weather service, and there is no recent forecast saved for ${esc(state.profile.place?.name)}.</p><div class="row"><button class="btn red" data-act="retry">Try again</button><a class="btn line" href="#/check">I feel unwell</a></div></div></div></section>`;
}

function verdict(n) {
  const day = preview ?? n.cycle?.day;
  const p = preview == null ? n.profile : onDay(n.profile, n.today, preview);
  const a = assess(n.hour, p, n.lines);
  const c = n.cycle;
  const where = !c ? '' : preview != null && preview !== c.day ? `If today were day ${day} of ${c.length}` : c.day === 0 ? 'Treatment day' : `Day ${c.day} after treatment${c.assumed ? ', if your last cycle went to plan' : ''}`;
  return `<div class="level l${a.level}" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i class="${i <= a.level ? 'on' : ''}"></i>`).join('')}</div>
    <p class="where">${where || esc(n.profile.place.name)}</p>
    <h1>${LEVELS[a.level].title}</h1>
    <p>Feels like <b>${deg(n.hour.feels)}</b> in ${esc(n.profile.place.name)}. ${deg(n.hour.temp)} in the air, ${describe(n.hour.code)}, wind ${speed(n.hour.wind)}.</p>
    ${a.reasons.length ? `<ul class="why">${a.reasons.slice(0, 3).map((r) => `<li>${esc(r.text)}${src(r.source)}</li>`).join('')}</ul>` : '<p>Nothing in the weather stands out for you right now.</p>'}`;
}

const choice = (name, list, on, legend) => `<fieldset><legend>${legend}</legend><div class="choices">${list.map((t, i) => `<label><input type="radio" name="${name}" value="${i}" ${on === i ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;

function dayPanel(n, d) {
  const c = d.cycle, events = state.events.filter((e) => e.date === d.date);
  const cold = c?.inColdWindow, name = d.date === n.today ? 'Today' : weekday(d.date, 'long');
  return `<h3>${name}, ${shortDate(d.date)}</h3>
    <p class="where">${c ? (d.treatment ? (c.assumed || d.date > n.today ? 'Treatment expected' : 'Treatment day') : `Day ${c.day} after treatment`) : ''}${cold && !d.treatment ? ', cold-sensitive' : ''}</p>
    ${d.over ? '<p>The daytime hours have passed. Rest well tonight.</p>' : `<p><b>${LEVELS[d.level].title}.</b> Gentlest around ${clock(d.best.time)}, when it feels like ${deg(d.best.feels)}. The day runs from ${deg(d.low)} to ${deg(d.high)}.</p>
    ${d.reasons[0] ? `<p>${esc(d.reasons[0].text)}${src(d.reasons[0].source)}</p>` : ''}`}
    ${d.rough ? '<p class="small">This far ahead the weather is only a rough guess. Look again closer to the day.</p>' : ''}
    ${events.length ? `<ul class="events">${events.map((e) => { const w = eventWeather(e, n.f, n.profile, n.lines); return `<li><b>${e.time ? `${e.time} ` : ''}${esc(e.text || EVENT_KINDS[e.kind])}</b>${w ? `<span class="chip l${w.level}">${LEVELS[w.level].short}</span><span>feels like ${deg(w.hour.feels)} on the way</span>` : ''}<button type="button" class="link" data-drop="${esc(e.id)}">Remove</button></li>`; }).join('')}</ul>` : ''}`;
}

export function render() {
  const n = now();
  if (!n.f) return weatherProblem();
  const p = n.profile, c = n.cycle;
  const next = n.f.hours.slice(n.index, n.index + 16), days = daysAhead(n.f, n.index, n.today, p, n.lines);
  if (!days.some((d) => d.date === picked)) picked = (days.find((d) => !d.over) ?? days[0]).date;
  const logged = state.log.filter((e) => e.type === 'cold' && e.date === n.today), mine = state.log.find((e) => e.type === 'day' && e.date === n.today);
  return `<section class="hero today">
    <canvas class="scene" id="scene" role="img" aria-label="Knitted scene of the weather now: feels like ${deg(n.hour.feels)}, ${describe(n.hour.code)}"></canvas>
    <div class="tag hero-tag" id="verdict" aria-live="polite">${verdict(n)}</div>
  </section>
  ${live.error === 'stale' ? `<p class="notice">You are offline. This forecast was saved ${new Date(live.at).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.</p>` : ''}
  <section class="band sky"><div class="wrap">
    <div class="split"><h2>The next hours</h2><a class="btn mari" href="#/out">Find a time to go out</a></div>
    <div class="hills" tabindex="0" role="group" aria-label="Hour by hour"><div class="hills-in"><canvas id="hills" aria-hidden="true"></canvas>
      <ol>${next.map((h) => `<li><b>${deg(h.feels)}</b><span>${clock(h.time)}</span><small>${LEVELS[assess(h, p, n.lines).level].short}</small></li>`).join('')}</ol></div></div>
    <p class="small">Higher hills feel warmer. The colour shows how careful to be, for you.</p>
  </div></section>
  <canvas class="trim" data-trim="hearts,#8fc1ee,#3c2154,#a81f3a" aria-hidden="true"></canvas>
  <section class="band plum" id="checkin"><div class="wrap duo checkin">
    <div class="patch"><canvas id="patch" role="img" aria-label="A knitted mitten that shows how you feel today"></canvas><p class="lead">${mine ? 'Knitted in. Change it any time today.' : 'Your day as a mitten. It changes as you answer.'}</p></div>
    <form class="tag felt" id="log" novalidate><h2>How are you today?</h2><p>Answer what you like and leave the rest. It takes ten seconds.</p>
      ${choice('energy', ENERGY, mine?.energy, 'Energy')}
      ${choice('tingle', TINGLE, mine?.tingle, 'Tingling or numbness')}
      ${choice('sense', SENSES, null, 'Did the cold hurt?')}
      <div class="choices where-row" role="group" aria-label="Where did it hurt or not hurt"><label><input type="radio" name="where" value="outside" checked><span>Outside</span></label><label><input type="radio" name="where" value="indoors"><span>Indoors</span></label></div>
      <label class="temp">Temperature in °${p.unit}, if you took it<input id="t" inputmode="decimal" autocomplete="off" placeholder="${toUnit(36.8).toFixed(1)}" value="${mine?.tempC != null ? toUnit(mine.tempC).toFixed(1) : ''}"></label>
      <p id="err" class="error" role="alert"></p>
      <button class="btn red">Knit it into my diary</button>
      ${logged.length ? `<ul class="logged">${logged.map((e) => `<li>Cold: ${SENSES[e.sense].toLowerCase()}, ${e.where}${e.feels != null ? `, felt like ${deg(e.feels)}` : ''} <button type="button" class="link" data-undo="${esc(e.id)}">Remove</button></li>`).join('')}</ul>` : ''}
      ${n.lines.learnedIn || n.lines.learnedOut ? `<p class="small">From your diary, Mitten now warns you from ${n.lines.learnedIn ? `${deg(n.lines.lineIn)} on sensitive days` : ''}${n.lines.learnedIn && n.lines.learnedOut ? ' and ' : ''}${n.lines.learnedOut ? `${deg(n.lines.lineOut)} on other days` : ''}. The diary can only make it more careful.</p>` : ''}
    </form></div></section>
  <canvas class="trim" data-trim="zigzag,#3c2154,#f6b32e,#c22b22" aria-hidden="true"></canvas>
  <section class="band marigold"><div class="wrap">
    <div class="split"><h2>Your next two weeks</h2>${c ? `<p>Next treatment expected ${shortDate(c.next)}. <button class="link" data-act="treated">I had treatment today</button></p>` : '<p><a href="#/setup">Add your treatment days</a> to see them here.</p>'}</div>
    <div class="weeks" role="group" aria-label="Pick a day">${days.map((d) => `<button data-date="${d.date}" class="${d.cycle?.inColdWindow ? 'frost' : ''} ${d.rough ? 'rough' : ''}" aria-pressed="${d.date === picked}" aria-label="${weekday(d.date, 'long')} ${shortDate(d.date)}, ${LEVELS[d.level].short}, feels like ${deg(d.best.feels)}${d.treatment ? ', treatment' : d.cycle ? `, day ${d.cycle.day} of your cycle` : ''}${state.events.some((e) => e.date === d.date) ? ', something planned' : ''}">
      <span class="dow">${d.date === n.today ? 'Today' : weekday(d.date)} ${+d.date.slice(8)}</span><i class="tile"><canvas data-sky="${d.kind}"></canvas></i><b>${deg(d.best.feels)}</b><span class="chip l${d.level}">${LEVELS[d.level].short}</span>
      <small>${d.treatment ? 'Treatment' : d.cycle ? `Day ${d.cycle.day}` : '&nbsp;'}</small>${state.events.some((e) => e.date === d.date) ? '<em aria-hidden="true"></em>' : ''}</button>`).join('')}</div>
    <p class="weeks-key"><span><i class="k-frost"></i>Cold-sensitive days</span><span><i class="k-event"></i>Something planned</span><span><i class="k-rough"></i>Rough forecast</span></p>
    <div class="duo even ahead"><div class="tag felt" id="day" aria-live="polite">${dayPanel(n, days.find((d) => d.date === picked))}</div>
      <form class="tag felt" id="event"><h3>Add an appointment</h3><p>Mitten tells you how the way there will feel.</p>
        <div class="grid2"><label>What<select name="kind">${Object.entries(EVENT_KINDS).map(([id, t]) => `<option value="${id}">${t}</option>`).join('')}</select></label><label>Name (optional)<input name="text" maxlength="80" autocomplete="off" placeholder="Blood test"></label>
        <label>Day<input type="date" name="date" required min="${n.today}" value="${picked}"></label><label>Time<input type="time" name="time" value="10:00"></label></div>
        <div class="row"><button class="btn red">Add it</button><button type="button" class="btn line" id="ics">Save to my calendar</button></div></form></div>
    ${c ? `<div class="whatif"><h3>Same weather, another day of your cycle</h3><div class="beads" role="group" aria-label="See today's weather on another day of your cycle">${Array.from({ length: c.length }, (_, d) => `<button data-day="${d}" class="${p.flags.cold && d <= p.coldDays ? 'frost' : ''}" aria-pressed="${(preview ?? c.day) === d}" aria-label="Day ${d}${d === 0 ? ', treatment day' : ''}${d === c.day ? ', today' : ''}">${d}${d === c.day ? '<small>today</small>' : ''}</button>`).join('')}</div>
    <p>Tap a day and the answer at the top changes. ${p.flags.cold ? 'The icy days are the ones when cold can hurt most.' : ''}</p></div>` : ''}
  </div></section>
  <canvas class="trim" data-trim="flakes,#f6b32e,#a81f3a,#2f5fc4" aria-hidden="true"></canvas>
  <section class="band red"><div class="wrap split callout"><div><h2>Shivering, or just not right?</h2><p class="lead">During treatment a chill can be a fever. Three questions, about a minute.</p></div><a class="btn white" href="#/check">Is it the cold, or a call?</a></div></section>`;
}

export function mount(root, go, rerender) {
  const n = now(); if (!n.f) return;
  const h = n.hour, p = n.profile;
  new Surface($('#scene'), {
    paint: makeScene(() => ({ time: timeOfDay(+h.time.slice(11, 13), h.light), big: deg(h.feels), snow: h.kind === 'snow' ? 1.3 : h.kind === 'ice' ? 0.7 : h.temp <= 2 ? 0.35 : 0, wind: h.wind, clear: innerWidth > 860 ? (innerWidth * 0.05 + 500) / 11 : 0 })),
    stitch: innerWidth < 720 ? 7 : 11, animated: true, touch: true,
  });
  const next = n.f.hours.slice(n.index, n.index + 16).map((x) => ({ ...x, level: assess(x, p, n.lines).level }));
  const hills = $('#hills'); hills.style.aspectRatio = `${next.length * HOURS.each} / ${HOURS.rows * 0.86}`;
  new Surface(hills, { paint: paintHours(next), cols: next.length * HOURS.each, rows: HOURS.rows, animated: true });
  $$('[data-sky]').forEach((c) => new Surface(c, { ...SKY_ICON, paint: paintSky(c.dataset.sky), animated: true }));
  trims(Surface, paintTrim, TRIM_ROWS);

  // the mitten follows the form
  const form = $('#log'), val = (name) => { const v = new FormData(form).get(name); return v == null || v === '' ? null : +v; };
  const reading = () => { const raw = $('#t').value.trim(); if (!raw) return null; const c = fromUnit(parseFloat(raw.replace(',', '.'))); return /^\d{2,3}([.,]\d+)?$/.test(raw) && c >= 28 && c <= 44 ? Math.round(c * 100) / 100 : NaN; };
  const patch = new Surface($('#patch'), { ...PATCH, animated: true, paint: paintPatch(() => { const t = reading(); return { energy: val('energy'), tingle: val('tingle'), sense: val('sense') ?? null, tempC: Number.isNaN(t) ? null : t, warn: needsCheck(t, p.feverC) }; }) });
  form.addEventListener('input', () => patch.redraw());
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const t = reading(), sense = val('sense'), energy = val('energy'), tingle = val('tingle'), where = new FormData(form).get('where');
    if (Number.isNaN(t)) { $('#err').textContent = `That does not look like a body temperature in °${p.unit}. Example: ${toUnit(36.8).toFixed(1)}.`; $('#t').focus(); return; }
    if ([t, sense, energy, tingle].every((x) => x == null)) { $('#err').textContent = 'Pick at least one answer first.'; return; }
    checkIn(n.today, { energy, tingle, tempC: t });
    if (sense != null) addLog({ type: 'cold', date: n.today, sense, where, feels: where === 'outside' ? h.feels : null });
    if (needsCheck(t, p.feverC)) { prefill(t); toast(`${bodyTemp(t)} needs a closer look`); go('check'); return; }
    toast('Knitted into your diary'); rerender('#log button.red');
  });
  $$('[data-undo]').forEach((b) => b.addEventListener('click', () => { removeLog(b.dataset.undo); rerender('#log button.red'); }));

  const days = daysAhead(n.f, n.index, n.today, p, n.lines);
  const drops = () => $$('[data-drop]').forEach((b) => b.addEventListener('click', () => { state.events = state.events.filter((e) => e.id !== b.dataset.drop); save(); rerender(`[data-date="${picked}"]`); })); drops();
  $$('[data-date]').forEach((b) => b.addEventListener('click', () => {
    picked = b.dataset.date; $$('[data-date]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $('#day').innerHTML = dayPanel(n, days.find((d) => d.date === picked)); $('#event [name=date]').value = picked; drops();
  }));
  $('#event').addEventListener('submit', (e) => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); if (!d.date || d.date < n.today) return;
    state.events = [...state.events, stamp({ kind: d.kind, date: d.date, time: d.time, text: d.text.trim() })].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); save();
    picked = d.date; toast('Added'); rerender(`[data-date="${picked}"]`);
  });
  $('#ics').onclick = () => download('mitten.ics', calendarFile(state.events.filter((e) => e.date >= n.today), p, n.today), 'text/calendar');

  $$('[data-day]').forEach((b) => b.addEventListener('click', () => {
    preview = +b.dataset.day === n.cycle.day ? null : +b.dataset.day;
    $$('[data-day]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $('#verdict').innerHTML = verdict(n);
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));
  $('[data-act=treated]')?.addEventListener('click', () => {
    if (!confirm('Set today as your latest treatment day?')) return;
    p.lastTreatment = n.today; p.treatments = [...new Set([...p.treatments, n.today])]; preview = null; save(); rerender();
  });
}
