import { state, erase } from '../lib/store.js';
import { scarfDays, writtenPattern, YARNS } from '../lib/scarf.js';
import { cycleInfo } from '../lib/cycle.js';
import { EMERGENCY, FEELINGS, RESULTS } from '../lib/check.js';
import { SCARF, paintScarf, scarfRows } from '../knit/scarf.js';
import { Surface } from '../knit/renderer.js';
import { now } from '../context.js';
import { SENSES, weatherProblem } from './today.js';
import { $, bodyTemp, copy, deg, esc, shortDate, toast } from '../ui.js';

export const title = 'My scarf';
const signs = new Map([...EMERGENCY, ...FEELINGS].map((x) => [x.id, x.label]));

const about = (d) => `<b>${shortDate(d.date)}</b> ${d.yarn.name}, low of ${deg(d.low)}${d.treatment ? ', treatment day' : ''}${d.sense ? `, cold: ${SENSES[d.sense].toLowerCase()}` : ''}`;
const yarnRange = (y, i) => (i === 0 ? `below ${deg(y.below)}` : y.below === Infinity ? `${deg(YARNS[i - 1].below)} and up` : `${deg(YARNS[i - 1].below)} to ${deg(y.below)}`);

export function render() {
  const n = now(); if (!n.f) return weatherProblem();
  const days = scarfDays(n.f.days, n.today, n.profile, state.log);
  const log = [...state.log].sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at));
  return `<section class="band sky top"><div class="wrap scarf-duo">
    <div class="scarf"><canvas id="scarf" role="img" aria-label="Knitted scarf of the last ${days.length} days. The same information is in the written pattern."></canvas><p id="day" class="tag mini" aria-live="polite">${about(days.at(-1))}</p></div>
    <div><h1>Your winter so far</h1><p class="lead">One stripe for each day, in the colour of its lowest feels-like temperature. Newest at the top.</p>
      <ul class="yarns">${YARNS.map((y, i) => `<li><i style="background:${y.hex}"></i><b>${y.name}</b><span>${yarnRange(y, i)}</span></li>`).join('')}<li><i class="tx"></i><b>White pattern</b><span>treatment day</span></li><li><i class="dots"></i><b>Dots</b><span>how much the cold hurt</span></li></ul>
      <div class="row"><button class="btn red" id="png">Save as a picture</button><button class="btn white" id="pat">Copy the knitting pattern</button></div>
      <div class="tag report"><div class="split"><h2>For your care team</h2><button class="btn line" id="print">Print</button></div>
        <p>${n.cycle ? `Last treatment ${shortDate(n.profile.lastTreatment)}, every ${n.profile.cycle} days. ` : ''}${log.length ? `${log.length} ${log.length === 1 ? 'entry' : 'entries'}.` : ''}</p>
        ${log.length ? `<div class="scroll"><table><thead><tr><th>Date</th><th>Cycle day</th><th>What happened</th></tr></thead><tbody>${log.map((e) => `<tr><td>${shortDate(e.date)}</td><td>${cycleInfo(n.profile, e.date)?.day ?? '–'}</td><td>${e.type === 'cold' ? `Cold sensation: ${SENSES[e.sense].toLowerCase()}, ${e.where}${e.feels != null ? `, felt like ${deg(e.feels)}` : ''}` : `Check: ${RESULTS[e.result].title.toLowerCase()}. ${e.tempC != null ? bodyTemp(e.tempC) : 'No temperature'}${e.signs.length ? `. ${esc(e.signs.map((s) => signs.get(s)).join('; '))}` : ''}`}</td></tr>`).join('')}</tbody></table></div>` : '<p>Your diary is empty. On Today, note how the cold felt and it will appear here.</p>'}</div>
      ${state.example ? '' : '<p><button class="link" id="erase">Erase everything on this device</button></p>'}
    </div></div></section>`;
}

export function mount(root, go) {
  const n = now(); if (!n.f) return;
  const days = scarfDays(n.f.days, n.today, n.profile, state.log), rows = scarfRows(days), c = $('#scarf');
  c.style.aspectRatio = `${SCARF.cols} / ${rows * 0.86}`;
  new Surface(c, { paint: paintScarf(days), cols: SCARF.cols, rows });
  const at = (e) => { const b = c.getBoundingClientRect(), row = ((e.clientY - b.top) / b.height) * rows - SCARF.fringe, d = days[days.length - 1 - Math.floor(row / 4)]; if (d) $('#day').innerHTML = about(d); };
  c.addEventListener('pointermove', at); c.addEventListener('click', at);
  $('#png').onclick = () => c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-winter-scarf.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
  $('#pat').onclick = () => copy(writtenPattern(days, deg));
  $('#print').onclick = () => print();
  $('#erase')?.addEventListener('click', () => { if (confirm('Erase your details, diary and saved forecast from this device? This cannot be undone.')) { erase(); toast('Erased'); go(''); } });
}
