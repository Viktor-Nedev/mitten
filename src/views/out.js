import { findWindows } from '../lib/outing.js';
import { LEVELS } from '../lib/caution.js';
import { avoidList, wearList } from '../lib/wear.js';
import { cycleInfo } from '../lib/cycle.js';
import { DOLL, paintDoll } from '../knit/doll.js';
import { GEAR_ICON, paintGear, paintYard } from '../knit/gear.js';
import { paintTrip } from '../knit/chart.js';
import { paintAsked } from '../knit/things.js';
import { paintTrim, TRIM_ROWS } from '../knit/trim.js';
import { Surface } from '../knit/renderer.js';
import { state, save, addLog } from '../lib/store.js';
import { TASKS, TELL } from '../lib/kit.js';
import { encodeHelp } from '../lib/helplink.js';
import { tripState } from '../lib/trip.js';
import { SENSES } from '../lib/diary.js';
import { clockAt, drawStrip, onTick } from '../strip.js';
import { now } from '../context.js';
import { weatherProblem } from './today.js';
import parcel from '../art/parcel.webp';
import { $, $$, clock, dayName, deg, esc, share, copy, src, soles, toast, trims } from '../ui.js';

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

/** The outing panel: before, on the way out, on the way back, and home again. */
function tripPanel() {
  const t = state.trip && tripState(state.trip);
  if (!t) return `<h2>Going now?</h2><p>Mitten splits your time in two, so you turn back while it still feels fine.</p>
    <p class="lead">Out for <b>${LENGTHS.find(([m]) => m === minutes)[1].toLowerCase()}</b>: turn back at ${clockAt(Date.now() + minutes * 30000)}, home by ${clockAt(Date.now() + minutes * 60000)}.</p>
    <button class="btn red" id="leave">I am going out now</button>
    <p class="small">Your phone may stay silent while it is locked, so remember the time, or set an alarm too.</p>`;
  if (t.phase === 'over' || state.trip.home) return `<h2>Welcome home</h2><p>Did the cold hurt while you were out? Your answer makes the next advice fit you better.</p>
    <div class="choices" role="group" aria-label="Did the cold hurt?">${SENSES.map((s, i) => `<button class="btn line" data-felt="${i}">${s}</button>`).join('')}</div>
    ${t.phase === 'over' && !state.trip.home ? '<p>Still outside? Head for the nearest warm place, and call someone if you need help.</p>' : ''}<button class="link" id="skip">Skip this</button>`;
  return `<p class="where">Home by ${clockAt(t.homeAt)}</p><h2>${t.phase === 'out' ? `Turn back at ${clockAt(t.turnAt)}` : 'Turn back now'}</h2>
    <p class="lead">${t.phase === 'out' ? `${t.toTurn} ${t.toTurn === 1 ? 'minute' : 'minutes'} until you turn around.` : `${t.left} ${t.left === 1 ? 'minute' : 'minutes'} left of the time you gave yourself.`}</p>
    <p>If your hands, face or throat start to hurt, go somewhere warm straight away. If it is hard to breathe, call emergency services.${src('macOx')}</p>
    <button class="btn red" id="home">I am home</button>`;
}

const link = () => `${location.origin}${location.pathname}#/help/${encodeHelp({ date: now().today, ...ask })}`;
let ask = null;
const startAsk = (p) => ({ name: '', note: '', tasks: ['shop', 'cook'], tell: TELL.filter((t) => t.flag && p.flags[t.flag]).map((t) => t.id) });

export function render() {
  const n = now(); if (!n.f) return weatherProblem();
  ask ??= startAsk(n.profile);
  const windows = findWindows(n.f.hours, n.index, minutes, n.profile, n.lines);
  pick = Math.min(pick, Math.max(0, windows.length - 1));
  const w = windows[pick];
  const head = `<div class="split"><h1>Going out</h1><div class="choices" role="group" aria-label="How long will you be outside?">${LENGTHS.map(([m, t]) => `<label><input type="radio" name="len" value="${m}" ${m === minutes ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></div>`;
  const trip = `<section class="trip" id="trip"><canvas class="scene" id="path" aria-hidden="true"></canvas><div class="wrap"><div class="tag felt" id="trip-panel" aria-live="polite">${tripPanel()}</div></div></section>`;
  const running = Boolean(state.trip);
  if (!w) return `<section class="band marigold top"><div class="wrap">${head}<div class="tag"><h2>No daytime hours left in the forecast</h2><p>Check again tomorrow morning.</p></div></div></section>${trip}`;
  const items = wearList(w.hour, n.profile), avoid = avoidList(n.profile, cycleInfo(n.profile, w.start.slice(0, 10)));
  worn = new Set([...worn].filter((s) => items.some((i) => (i.slot ?? i.name) === s)));
  return `${running ? `<div class="under-nav">${trip}</div>` : ''}<section class="band marigold ${running ? '' : 'top'}"><div class="wrap">${head}
    <div class="windows" role="group" aria-label="Best times">${windows.map((x, i) => `<button class="tag window" data-pick="${i}" aria-pressed="${i === pick}"><span class="best">${i ? 'Another option' : 'Gentlest time'}</span><b>${dayName(x.start, n.today)} ${clock(x.start)}</b><span class="chip l${x.level}">${x.level === 3 ? 'Hard on you' : LEVELS[x.level].short}</span><span>feels like ${deg(x.feels)}</span></button>`).join('')}</div>
    ${w.level === 3 ? `<p class="lead"><b>None of the times ahead is gentle for you.</b> If it can wait, let it wait, or <a href="#help">ask someone to help</a>. If you must go, dress for it below.</p>` : w.reasons[0] ? `<p class="lead">${esc(w.reasons[0].text)}</p>` : ''}
  </div></section>
  <canvas class="trim" data-trim="flakes,#f6b32e,#8fc1ee,#2f5fc4" aria-hidden="true"></canvas>
  <section class="band sky yard out-yard"><canvas id="yard" class="scene" aria-hidden="true"></canvas><div class="wrap duo dress">
    <div class="doll-box"><canvas id="doll" role="img" aria-label="A knitted person who puts on each item you tick"></canvas></div>
    <div class="tag felt closet"><h2>Put this on</h2><p>Tick each thing as you put it on.</p><ul class="wear">${items.map((i) => { const k = i.slot ?? i.name; return `<li><label class="tick">${i.slot ? `<i class="tile"><canvas data-gear-icon="${i.slot}"></canvas></i>` : '<i class="tile plain" aria-hidden="true"></i>'}<span><b>${esc(i.name)}</b><small>${esc(i.why)}</small></span><input type="checkbox" data-wear="${esc(k)}" ${worn.has(k) ? 'checked' : ''}></label>${src(i.source)}</li>`; }).join('')}</ul>
      <p id="ready" class="lead" role="status"></p></div></div></section>
  ${running ? '' : `<canvas class="trim" data-trim="zigzag,#eaf2fd,#1d2465,#f6b32e" aria-hidden="true"></canvas>${trip}<canvas class="trim" data-trim="flakes,#d9e2fb,${avoid.length ? '#3c2154' : '#8fc1ee'},#a81f3a" aria-hidden="true"></canvas>`}
  ${avoid.length ? `<section class="band plum"><div class="wrap"><h2>Skip these for now</h2><ul class="avoid">${avoid.map((a) => `<li class="tag felt plum">${esc(a.text)}${src(a.source)}</li>`).join('')}</ul></div></section>` : ''}
  <canvas class="trim" data-trim="hearts,${avoid.length ? '#3c2154' : '#d9e2fb'},#8fc1ee,#a81f3a" aria-hidden="true"></canvas>
  <section class="band sky" id="help"><div class="wrap"><h2>Ask someone instead</h2><p class="lead">People often want to help and do not know how. This tells them exactly what to do.</p>
    <div class="duo even asks">
    <div><div class="tag felt"><h3>One quick message</h3><div class="choices" role="group" aria-label="What would help?">${HELP.map(([id, t]) => `<label><input type="radio" name="help" value="${id}" ${id === help ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
      <label>Your message<textarea id="msg" rows="6">${esc(message(w, n))}</textarea></label><div class="row"><button class="btn red" id="share">Send it</button><button class="btn line" id="copy">Copy</button></div></div>
      <div class="asked" aria-hidden="true"><canvas id="asked"></canvas></div><img class="photo" src="${parcel}" width="800" height="668" alt="" loading="lazy" decoding="async"></div>
    <form class="tag felt" id="page"><h3>A page for everyone who asks “how can I help?”</h3><p>Pick what would help. They open a link and see it, with no app and no account.</p>
      <div class="ticks two" role="group" aria-label="What would help">${TASKS.map((t) => `<label class="tick"><input type="checkbox" name="tasks" value="${t.id}" ${ask.tasks.includes(t.id) ? 'checked' : ''}><span><b>${t.label}</b></span></label>`).join('')}</div>
      <h3>What they should know</h3><div class="ticks" role="group" aria-label="What they should know">${TELL.map((t) => `<label class="tick"><input type="checkbox" name="tell" value="${t.id}" ${ask.tell.includes(t.id) ? 'checked' : ''}><span>${t.text}</span></label>`).join('')}</div>
      <div class="grid2"><label>First name (optional)<input name="name" maxlength="40" autocomplete="off" value="${esc(ask.name)}"></label><label>A note (optional)<input name="note" maxlength="280" autocomplete="off" value="${esc(ask.note)}" placeholder="The key is with Ana next door"></label></div>
      <p id="page-err" class="error" role="alert"></p>
      <div class="row"><button class="btn red">Send the link</button><button type="button" class="btn line" id="page-copy">Copy the link</button><a class="btn line" id="page-see" target="_blank" rel="noopener" href="${esc(link())}">See the page</a></div>
      <p class="small">Everything on the page travels inside the link, and Mitten stores nothing. Anyone who has the link can read it. Your diary, your treatment dates and your team’s number are not in it.</p></form></div></div></section>`;
}

export function mount(root, go, rerender) {
  const n = now(); if (!n.f) return;
  const w = findWindows(n.f.hours, n.index, minutes, n.profile, n.lines)[pick];
  $$('[name=len]').forEach((r) => r.addEventListener('change', () => { minutes = +r.value; pick = 0; rerender(`[name=len][value="${minutes}"]`); }));
  trims(Surface, paintTrim, TRIM_ROWS);

  const path = new Surface($('#path'), { paint: paintTrip(() => state.trip && tripState(state.trip)), stitch: innerWidth < 720 ? 6 : 9, animated: true });
  const panel = $('#trip-panel'); let shown = panel.innerHTML;
  const wire = () => {
    $('#leave')?.addEventListener('click', () => { state.trip = { start: Date.now(), minutes, feels: n.hour.feels, date: n.today }; save(); rerender(''); scrollTo({ top: 0 }); $('#home')?.focus({ preventScroll: true }); });
    $('#home')?.addEventListener('click', () => { state.trip.home = true; save(); refresh(); $('[data-felt]')?.focus(); });
    const end = () => { state.trip = null; save(); drawStrip('out'); rerender('h1'); };
    $$('[data-felt]').forEach((b) => b.addEventListener('click', () => { addLog({ type: 'cold', date: state.trip.date, sense: +b.dataset.felt, where: 'outside', feels: state.trip.feels }); toast('Added to that day’s stripe'); end(); }));
    $('#skip')?.addEventListener('click', end);
  };
  const refresh = () => { const next = tripPanel(); if (next === shown) return; shown = next; const id = panel.contains(document.activeElement) ? document.activeElement.id : ''; panel.innerHTML = next; wire(); path.redraw(); if (id) $(`#${id}`)?.focus(); };
  wire(); onTick(panel, refresh);

  if (!w) return;
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => { pick = +b.dataset.pick; rerender(`[data-pick="${pick}"]`); }));
  const s = new Surface($('#doll'), { paint: paintDoll(worn, false), cols: DOLL.cols, rows: DOLL.rows, animated: true });
  new Surface($('#yard'), { paint: paintYard(soles('#doll', '#yard', DOLL), w.hour.kind === 'snow' ? 1.6 : w.hour.temp <= 1 ? 0.6 : 0), stitch: innerWidth < 720 ? 7 : 10, animated: true });
  $$('[data-gear-icon]').forEach((c) => new Surface(c, { ...GEAR_ICON, paint: paintGear(c.dataset.gearIcon) }));
  const boxes = $$('[data-wear]');
  const ready = () => { $('#ready').textContent = boxes.every((b) => b.checked) ? 'All set. Take your phone, and turn back if it starts to hurt.' : ''; };
  boxes.forEach((b) => b.addEventListener('change', () => { b.checked ? worn.add(b.dataset.wear) : worn.delete(b.dataset.wear); s.redraw(); ready(); }));
  ready();
  $$('[name=help]').forEach((r) => r.addEventListener('change', () => { help = r.value; $('#msg').value = message(w, n); }));
  $('#share').onclick = () => share($('#msg').value); $('#copy').onclick = () => copy($('#msg').value);

  const form = $('#page'), asked = new Surface($('#asked'), { cols: 84, rows: 21, paint: paintAsked(() => TASKS.filter((t) => ask.tasks.includes(t.id)).map((t) => t.icon)) });
  form.addEventListener('input', () => { const d = new FormData(form); ask = { name: d.get('name'), note: d.get('note'), tasks: d.getAll('tasks'), tell: d.getAll('tell') }; $('#page-err').textContent = ''; $('#page-see').href = link(); asked.redraw(); });
  const ok = () => { if (ask.tasks.length) return true; $('#page-err').textContent = 'Pick at least one thing that would help.'; return false; };
  form.addEventListener('submit', (e) => { e.preventDefault(); if (ok()) share(`Thank you for asking how to help. Here is what would: ${link()}`); });
  $('#page-copy').onclick = () => { if (ok()) copy(link()); };
  $('#page-see').addEventListener('click', (e) => { if (!ok()) e.preventDefault(); });
}
