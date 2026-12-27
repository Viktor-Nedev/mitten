import { state, save, erase, backup, restore } from '../lib/store.js';
import { scarfDays, writtenPattern, YARNS } from '../lib/scarf.js';
import { cycleInfo } from '../lib/cycle.js';
import { EMERGENCY, FEELINGS, RESULTS } from '../lib/check.js';
import { SCARF, paintScarf, scarfRows } from '../knit/scarf.js';
import { paintQuilt, QUILT } from '../knit/chart.js';
import { paintRail, RAIL } from '../knit/things.js';
import { paintTrim, TRIM_ROWS } from '../knit/trim.js';
import { Surface } from '../knit/renderer.js';
import { live, now } from '../context.js';
import { byCycleDay, ENERGY, SENSES, suggestQuestions, TINGLE } from '../lib/diary.js';
import { weatherProblem } from './today.js';
import { $, $$, bodyTemp, copy, deg, download, esc, shortDate, src, toast, trims } from '../ui.js';

export const title = 'My scarf';
const signs = new Map([...EMERGENCY, ...FEELINGS].map((x) => [x.id, x.label]));

const about = (d) => `<b>${shortDate(d.date)}</b> ${d.yarn.name}, low of ${deg(d.low)}${d.treatment ? ', treatment day' : ''}${d.sense ? `, cold: ${SENSES[d.sense].toLowerCase()}` : ''}`;
const yarnRange = (y, i) => (i === 0 ? `below ${deg(y.below)}` : y.below === Infinity ? `${deg(YARNS[i - 1].below)} and up` : `${deg(YARNS[i - 1].below)} to ${deg(y.below)}`);


/** One line of the diary in words. */
function entry(e) {
  if (e.type === 'cold') return `Cold sensation: ${SENSES[e.sense].toLowerCase()}, ${e.where}${e.feels != null ? `, felt like ${deg(e.feels)}` : ''}`;
  if (e.type === 'day') return [e.energy != null && `Energy: ${ENERGY[e.energy].toLowerCase()}`, e.tingle != null && `tingling or numbness: ${TINGLE[e.tingle].toLowerCase()}`, e.tempC != null && `temperature ${bodyTemp(e.tempC)}`].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase());
  return `Check: ${RESULTS[e.result].title.toLowerCase()}. ${e.tempC != null ? bodyTemp(e.tempC) : 'No temperature'}${e.signs.length ? `. ${esc(e.signs.map((s) => signs.get(s)).filter(Boolean).join('; '))}` : ''}`;
}
const said = (c) => [c.energy != null && `energy ${ENERGY[c.energy].toLowerCase()}`, c.tingle != null && `tingling ${TINGLE[c.tingle].toLowerCase()}`, c.sense != null && `cold hurt ${SENSES[c.sense].toLowerCase()}`].filter(Boolean).join(', ');

/** A few plain facts about the winter so far. */
function numbers(days, n) {
  const cold = days.reduce((a, b) => (b.low < a.low ? b : a)), pain = days.filter((d) => d.sense > 0).length;
  return `<dl class="numbers">${[[deg(cold.low), `the coldest it felt, on ${shortDate(cold.date)}`], [days.filter((d) => d.low < 0).length, `days that felt below ${deg(0)}`], [days.filter((d) => d.treatment).length, 'treatment days on this scarf'], [pain, pain === 1 ? 'day when the cold hurt' : 'days when the cold hurt']].map(([b, t]) => `<div><dd>${b}</dd><dt>${t}</dt></div>`).join('')}</dl>`;
}

function quilt(n) {
  const cells = byCycleDay(n.profile, state.log);
  if (!n.cycle) return '<h2>Your cycle, day by day</h2><p>Add your last treatment day in <a href="#/setup">My details</a>, and your check-ins line up here by day of the cycle.</p>';
  const filled = cells.filter((c) => c.count);
  return `<h2>Your cycle, day by day</h2><p>Every check-in, laid out by days since treatment. If a day has several, the hardest one shows. Bare squares were never filled in.</p>
    <div class="quilt" tabindex="0" role="group" aria-label="Diary by day of the cycle"><div class="quilt-in" style="--n:${cells.length}"><span></span><ol aria-hidden="true">${cells.map((c) => `<li>${c.day}</li>`).join('')}</ol><p aria-hidden="true"><span>Energy</span><span>Tingling</span><span>Cold hurt</span></p><canvas id="quilt" role="img" aria-label="${filled.length ? filled.map((c) => `Day ${c.day}: ${said(c)}`).join('. ') : 'Nothing noted yet'}"></canvas></div></div>
    <p class="small">More marks mean more tingling or pain. For energy, more bars and lighter wool mean more of it.</p>`;
}

export function render() {
  const n = now(); if (!n.f) return weatherProblem();
  const days = scarfDays(n.f.days, n.today, n.profile, state.log), log = [...state.log].sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at));
  const mine = state.questions, ideas = suggestQuestions(n.profile, state.log).filter((q) => !mine.includes(q.text));
  const temps = state.log.filter((e) => e.tempC != null).map((e) => e.tempC);
  return `<section class="band sky top"><div class="wrap scarf-duo">
    <div class="scarf"><canvas id="rail" aria-hidden="true"></canvas><canvas id="scarf" role="img" aria-label="Knitted scarf of the last ${days.length} days. The same information is in the written pattern."></canvas><p id="day" class="tag mini" aria-live="polite">${about(days.at(-1))}</p></div>
    <div><h1>Your winter so far</h1><p class="lead">One stripe for each day, in the colour of its lowest feels-like temperature. Newest at the top.</p>
      <ul class="yarns">${YARNS.map((y, i) => `<li><i style="background:${y.hex}"></i><b>${y.name}</b><span>${yarnRange(y, i)}</span></li>`).join('')}<li><i class="tx"></i><b>White pattern</b><span>treatment day</span></li><li><i class="dots"></i><b>Dots</b><span>how much the cold hurt</span></li></ul>
      <div class="row"><button class="btn red" id="png">Save as a picture</button><button class="btn white" id="pat">Copy the knitting pattern</button></div>
      ${numbers(days, n)}
      <div class="tag felt quilt-tag">${quilt(n)}</div>
      <div class="tag felt marigold keep"><h3>Keep a copy</h3><p>Your diary lives only on this device. Save a copy now and then, or move it to a new phone.</p><div class="row"><button class="btn night" id="save" ${state.example ? 'disabled' : ''}>Save a copy</button><label class="btn white file">Open a copy<input type="file" id="load" accept=".json,application/json"></label></div>${state.example ? '<p class="small">This is the example, so there is nothing of yours to save yet.</p>' : '<button class="link" id="erase">Erase everything on this device</button>'}</div>
    </div></div></section>
  <canvas class="trim" data-trim="hearts,#8fc1ee,#3c2154,#a81f3a" aria-hidden="true"></canvas>
  <section class="band plum" id="visit"><div class="wrap"><h2 class="no-print">For your next visit</h2><p class="lead no-print">Ten minutes go fast. Write your questions down now, and take one page with you.${src('nciQuestions')}</p>
    <div class="duo even visit-duo">
      <div class="tag felt no-print"><h3>My questions</h3><ul class="asks-list">${mine.map((q, i) => `<li><span>${esc(q)}</span><button class="link" data-del="${i}" aria-label="Remove: ${esc(q)}">Remove</button></li>`).join('') || '<li><span>None yet. Write one, or take one from your diary below.</span></li>'}</ul>
        <form id="ask" class="row stretch"><label class="grow">Add a question<input name="q" maxlength="300" autocomplete="off" required></label><button class="btn red">Add</button></form>
        ${ideas.length ? `<h3>From your diary</h3><ul class="ideas">${ideas.map((q) => `<li><button data-idea="${esc(q.text)}"><b aria-hidden="true">+</b><span>${esc(q.text)}</span></button></li>`).join('')}</ul>` : ''}</div>
      <div class="tag report"><div class="split"><h2>For my care team</h2><button class="btn line" id="print">Print</button></div>
        <p>${n.cycle ? `Last treatment ${shortDate(n.profile.lastTreatment)}, every ${n.profile.cycle} days. ` : ''}${log.length} ${log.length === 1 ? 'entry' : 'entries'}${log.length ? ` since ${shortDate(log.at(-1).date)}` : ''}.${temps.length ? ` Highest temperature noted ${bodyTemp(Math.max(...temps))}.` : ''}</p>
        ${mine.length ? `<h3>I would like to ask</h3><ol class="numbered">${mine.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>` : ''}
        <h3>What I noted</h3>${log.length ? `<div class="scroll" tabindex="0" role="group" aria-label="Diary"><table><thead><tr><th>Date</th><th>Cycle day</th><th>What happened</th></tr></thead><tbody>${log.map((e) => `<tr><td>${shortDate(e.date)}</td><td>${cycleInfo(n.profile, e.date)?.day ?? '–'}</td><td>${entry(e)}</td></tr>`).join('')}</tbody></table></div>` : '<p>Your diary is empty. Check in on Today and it will appear here.</p>'}
        <p class="small">Written by the patient with Mitten. Not a medical record.</p></div>
    </div></div></section>`;
}

export function mount(root, go, rerender) {
  const n = now(); if (!n.f) return;
  const days = scarfDays(n.f.days, n.today, n.profile, state.log), rows = scarfRows(days), c = $('#scarf');
  c.style.aspectRatio = `${SCARF.cols} / ${rows * 0.86}`;
  new Surface(c, { paint: paintScarf(days), cols: SCARF.cols, rows });
  const rail = $('#rail'); rail.style.aspectRatio = `${RAIL.cols} / ${RAIL.rows * 0.86}`; new Surface(rail, { ...RAIL, paint: paintRail });
  const q = $('#quilt'); if (q) { const cells = byCycleDay(n.profile, state.log); q.style.aspectRatio = `${cells.length * QUILT.cell} / ${QUILT.rows * 0.86}`; new Surface(q, { cols: cells.length * QUILT.cell, rows: QUILT.rows, paint: paintQuilt(cells) }); }
  trims(Surface, paintTrim, TRIM_ROWS);
  const at = (e) => { const b = c.getBoundingClientRect(), row = ((e.clientY - b.top) / b.height) * rows - SCARF.fringe, d = days[days.length - 1 - Math.floor(row / 4)]; if (d) $('#day').innerHTML = about(d); };
  c.addEventListener('pointermove', at); c.addEventListener('click', at);
  $('#png').onclick = () => c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-winter-scarf.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
  $('#pat').onclick = () => copy(writtenPattern(days, deg));
  $('#print').onclick = () => print();
  const add = (text) => { const t = text.trim(); if (t && !state.questions.includes(t)) { state.questions.push(t); save(); } rerender('#ask input'); };
  $('#ask').addEventListener('submit', (e) => { e.preventDefault(); add(new FormData(e.target).get('q')); });
  $$('[data-idea]').forEach((b) => b.addEventListener('click', () => add(b.dataset.idea)));
  $$('[data-del]').forEach((b) => b.addEventListener('click', () => { state.questions.splice(+b.dataset.del, 1); save(); rerender('#ask input'); }));
  $('#save').onclick = () => download(`mitten-${n.today}.json`, backup(), 'application/json');
  $('#load').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (!confirm('Open this copy? It replaces everything Mitten has saved on this device.')) { e.target.value = ''; return; }
    if (f.size < 5e6 && restore(await f.text())) { live.forecast = null; live.key = ''; toast('Your copy is open'); go('today'); } else { e.target.value = ''; toast('That file is not a Mitten copy'); }
  });
  $('#erase')?.addEventListener('click', () => { if (confirm('Erase your details, diary and saved forecast from this device? This cannot be undone.')) { erase(); toast('Erased'); go(''); } });
}
