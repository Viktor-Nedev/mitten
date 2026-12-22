import { findWindows } from '../lib/outing.js';
import { LEVELS } from '../lib/caution.js';
import { avoidList, wearList } from '../lib/wear.js';
import { cycleInfo } from '../lib/cycle.js';
import { DOLL, paintDoll } from '../knit/doll.js';
import { Surface } from '../knit/renderer.js';
import { now } from '../context.js';
import { weatherProblem } from './today.js';
import { $, $$, clock, dayName, deg, esc, share, copy, src } from '../ui.js';

export const title = 'Go out';
let minutes = 30, pick = 0, worn = new Set();
const LENGTHS = [[15, '15 min'], [30, 'Half an hour'], [60, '1 hour'], [120, '2 hours']];
const HELP = [['errand', 'Run an errand'], ['lift', 'Give me a lift'], ['walk', 'Come with me'], ['visit', 'Visit me instead']];
let help = 'errand';

function message(w, n) {
  const c = cycleInfo(n.profile, w.start.slice(0, 10));
  const why = c?.inColdWindow ? 'Cold air is painful for me in the days after treatment' : 'The cold is hard on me during treatment';
  const when = `${dayName(w.start, n.today).toLowerCase()} around ${clock(w.start)}`.replace(/^(mon|tues|wednes|thurs|fri|satur|sun)/, (d) => d[0].toUpperCase() + d.slice(1));
  return `Hi! ${why}, and it will feel like ${deg(w.feels)} ${when}. ${{ errand: 'Could you pick something up for me?', lift: 'Could you drive me, so I am not waiting outside?', walk: 'Could you come with me? It is safer with two.', visit: 'Could we meet at my place, where it is warm?' }[help]} Thank you.`;
}

export function render() {
  const n = now(); if (!n.f) return weatherProblem();
  const windows = findWindows(n.f.hours, n.index, minutes, n.profile, n.lines);
  pick = Math.min(pick, Math.max(0, windows.length - 1));
  const w = windows[pick];
  const head = `<div class="split"><h1>Going out</h1><div class="choices" role="group" aria-label="How long will you be outside?">${LENGTHS.map(([m, t]) => `<label><input type="radio" name="len" value="${m}" ${m === minutes ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></div>`;
  if (!w) return `<section class="band marigold top"><div class="wrap">${head}<div class="tag"><h2>No daytime hours left in the forecast</h2><p>Check again tomorrow morning.</p></div></div></section>`;
  const items = wearList(w.hour, n.profile), avoid = avoidList(n.profile, cycleInfo(n.profile, w.start.slice(0, 10)));
  worn = new Set([...worn].filter((s) => items.some((i) => (i.slot ?? i.name) === s)));
  return `<section class="band marigold top"><div class="wrap">${head}
    <div class="windows" role="group" aria-label="Best times">${windows.map((x, i) => `<button class="tag window" data-pick="${i}" aria-pressed="${i === pick}"><span class="best">${i ? 'Another option' : 'Gentlest time'}</span><b>${dayName(x.start, n.today)} ${clock(x.start)}</b><span class="chip l${x.level}">${x.level === 3 ? 'Hard on you' : LEVELS[x.level].short}</span><span>feels like ${deg(x.feels)}</span></button>`).join('')}</div>
    ${w.level === 3 ? `<p class="lead"><b>None of the times ahead is gentle for you.</b> If it can wait, let it wait, or <a href="#help">ask someone to help</a>. If you must go, dress for it below.</p>` : w.reasons[0] ? `<p class="lead">${esc(w.reasons[0].text)}</p>` : ''}
    <div class="duo dress"><div class="doll-box"><canvas id="doll" role="img" aria-label="A knitted person who puts on each item you tick"></canvas></div>
      <div><h2>Put this on</h2><ul class="wear">${items.map((i) => { const k = i.slot ?? i.name; return `<li><label class="tick"><input type="checkbox" data-wear="${esc(k)}" ${worn.has(k) ? 'checked' : ''}><span><b>${esc(i.name)}</b><small>${esc(i.why)}</small></span></label>${src(i.source)}</li>`; }).join('')}</ul>
      <p id="ready" class="lead" role="status"></p></div></div>
  </div></section>
  ${avoid.length ? `<section class="band plum"><div class="wrap"><h2>Skip these for now</h2><ul class="avoid">${avoid.map((a) => `<li>${esc(a.text)}${src(a.source)}</li>`).join('')}</ul></div></section>` : ''}
  <section class="band sky" id="help"><div class="wrap duo even"><div><h2>Ask someone instead</h2><p class="lead">People often want to help and do not know how. This tells them exactly what to do.</p>
    <div class="choices" role="group" aria-label="What would help?">${HELP.map(([id, t]) => `<label><input type="radio" name="help" value="${id}" ${id === help ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></div>
    <div class="tag"><label>Your message<textarea id="msg" rows="5">${esc(message(w, n))}</textarea></label><div class="row"><button class="btn red" id="share">Send it</button><button class="btn line" id="copy">Copy</button></div></div></div></section>`;
}

export function mount(root, go, rerender) {
  const n = now(); if (!n.f) return;
  const w = findWindows(n.f.hours, n.index, minutes, n.profile, n.lines)[pick];
  $$('[name=len]').forEach((r) => r.addEventListener('change', () => { minutes = +r.value; pick = 0; rerender(`[name=len][value="${minutes}"]`); }));
  if (!w) return;
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => { pick = +b.dataset.pick; rerender(`[data-pick="${pick}"]`); }));
  const s = new Surface($('#doll'), { paint: paintDoll(worn), ...DOLL, animated: true });
  const boxes = $$('[data-wear]');
  const ready = () => { $('#ready').textContent = boxes.every((b) => b.checked) ? 'All set. Take your phone, and turn back if it starts to hurt.' : ''; };
  boxes.forEach((b) => b.addEventListener('change', () => { b.checked ? worn.add(b.dataset.wear) : worn.delete(b.dataset.wear); s.redraw(); ready(); }));
  ready();
  $$('[name=help]').forEach((r) => r.addEventListener('change', () => { help = r.value; $('#msg').value = message(w, n); }));
  $('#share').onclick = () => share($('#msg').value); $('#copy').onclick = () => copy($('#msg').value);
}
