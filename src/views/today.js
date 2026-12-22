import { state, save, addLog, removeLog } from '../lib/store.js';
import { assess, LEVELS } from '../lib/caution.js';
import { addDays } from '../lib/cycle.js';
import { describe } from '../lib/weather.js';
import { Surface } from '../knit/renderer.js';
import { makeScene, timeOfDay } from '../knit/scene.js';
import { live, loadWeather, now } from '../context.js';
import { $, $$, clock, dayName, deg, esc, shortDate, src, toast } from '../ui.js';

export const title = 'Today';
let preview = null;
export const resetPreview = () => { preview = null; };
export const SENSES = ['Not at all', 'A little', 'Sharp', 'Painful'];

const onDay = (profile, date, day) => ({ ...profile, treatments: [], lastTreatment: addDays(date, -day) });
const speed = (kmh) => (state.profile.unit === 'F' ? `${Math.round(kmh / 1.609)} mph` : `${Math.round(kmh)} km/h`);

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

export function render() {
  const n = now();
  if (!n.f) return weatherProblem();
  const p = n.profile, c = n.cycle;
  const next = n.f.hours.slice(n.index, n.index + 16), feels = next.map((h) => h.feels), lo = Math.min(...feels), hi = Math.max(...feels);
  const logged = state.log.filter((e) => e.type === 'cold' && e.date === n.today);
  return `<section class="hero today">
    <canvas class="scene" id="scene" role="img" aria-label="Knitted scene of the weather now: feels like ${deg(n.hour.feels)}, ${describe(n.hour.code)}"></canvas>
    <div class="tag hero-tag" id="verdict" aria-live="polite">${verdict(n)}</div>
  </section>
  ${live.error === 'stale' ? `<p class="notice">You are offline. This forecast was saved ${new Date(live.at).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.</p>` : ''}
  ${c ? `<section class="band plum"><div class="wrap">
    <div class="split"><h2>Your cycle</h2><p>Next treatment expected ${shortDate(c.next)}. <button class="link" data-act="treated">I had treatment today</button></p></div>
    <div class="beads" role="group" aria-label="See today's weather on another day of your cycle">${Array.from({ length: c.length }, (_, d) => `<button data-day="${d}" class="${p.flags.cold && d <= p.coldDays ? 'frost' : ''}" aria-pressed="${(preview ?? c.day) === d}" aria-label="Day ${d}${d === 0 ? ', treatment day' : ''}${d === c.day ? ', today' : ''}">${d}${d === c.day ? '<small>today</small>' : ''}</button>`).join('')}</div>
    <p>${p.flags.cold ? 'The icy days are the ones when cold can hurt most. ' : ''}Tap a day to see how the same weather would feel to you then.</p>
  </div></section>` : ''}
  <section class="band sky"><div class="wrap">
    <div class="split"><h2>The next hours</h2><a class="btn line" href="#/out">Find a time to go out</a></div>
    <ol class="hours">${next.map((h) => { const a = assess(h, p, n.lines); return `<li><span class="t">${clock(h.time)}</span><span class="bar l${a.level}" style="height:${30 + ((h.feels - lo) / Math.max(4, hi - lo)) * 70}px"></span><b>${deg(h.feels)}</b><small>${LEVELS[a.level].short}</small></li>`; }).join('')}</ol>
  </div></section>
  <section class="band red"><div class="wrap duo even">
    <div><h2>Shivering, or just not right?</h2><p class="lead">During treatment a chill can be a fever. Three questions, about a minute.</p><a class="btn white" href="#/check">Is it the cold, or a call?</a></div>
    <form class="tag" id="log"><h2>Did the cold hurt today?</h2>
      <div class="choices" role="group" aria-label="How much">${SENSES.map((s, i) => `<label><input type="radio" name="sense" value="${i}" ${i ? '' : 'checked'}><span>${s}</span></label>`).join('')}</div>
      <div class="choices" role="group" aria-label="Where"><label><input type="radio" name="where" value="outside" checked><span>Outside</span></label><label><input type="radio" name="where" value="indoors"><span>Indoors</span></label></div>
      <button class="btn red">Knit it into my scarf</button>
      ${logged.length ? `<ul class="logged">${logged.map((e) => `<li>${SENSES[e.sense]}, ${e.where}${e.feels != null ? `, felt like ${deg(e.feels)}` : ''} <button type="button" class="link" data-undo="${esc(e.id)}">Remove</button></li>`).join('')}</ul>` : ''}
      ${n.lines.learnedIn || n.lines.learnedOut ? `<p class="small">From your diary, Mitten now warns you from ${n.lines.learnedIn ? `${deg(n.lines.lineIn)} on sensitive days` : ''}${n.lines.learnedIn && n.lines.learnedOut ? ' and ' : ''}${n.lines.learnedOut ? `${deg(n.lines.lineOut)} on other days` : ''}. The diary can only make it more careful.</p>` : ''}
    </form></div></section>`;
}

export function mount(root, go, rerender) {
  const n = now(); if (!n.f) return;
  const h = n.hour;
  new Surface($('#scene'), {
    paint: makeScene(() => ({ time: timeOfDay(+h.time.slice(11, 13), h.light), big: deg(h.feels), snow: h.kind === 'snow' ? 1.3 : h.kind === 'ice' ? 0.7 : h.temp <= 2 ? 0.35 : 0, wind: h.wind, clear: innerWidth > 860 ? (innerWidth * 0.05 + 500) / 11 : 0 })),
    stitch: innerWidth < 720 ? 7 : 11, animated: true, touch: true,
  });
  $$('[data-day]').forEach((b) => b.addEventListener('click', () => {
    preview = +b.dataset.day === n.cycle.day ? null : +b.dataset.day;
    $$('[data-day]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $('#verdict').innerHTML = verdict(n);
    const r = $('#verdict').getBoundingClientRect();
    if (r.bottom < 120) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));
  $('[data-act=treated]')?.addEventListener('click', () => {
    if (!confirm('Set today as your latest treatment day?')) return;
    const p = state.profile; p.lastTreatment = n.today; p.treatments = [...new Set([...p.treatments, n.today])]; preview = null; save(); rerender();
  });
  $('#log').addEventListener('submit', (e) => {
    e.preventDefault(); const d = new FormData(e.target), where = d.get('where');
    addLog({ type: 'cold', date: n.today, sense: +d.get('sense'), where, feels: where === 'outside' ? h.feels : null });
    toast('Added to today’s stripe'); rerender();
  });
  $$('[data-undo]').forEach((b) => b.addEventListener('click', () => { removeLog(b.dataset.undo); rerender(); }));
}
