import { state, save, addLog } from '../lib/store.js';
import { EMERGENCY, FEELINGS, RESULTS, emergencyNumber, phoneScript, triage } from '../lib/check.js';
import { BAG } from '../lib/kit.js';
import { YARNS } from '../lib/scarf.js';
import { NURSE, paintNurse, paintRoom } from '../knit/clinic.js';
import { BREATH, paintBreath, paintThermo, THERMO } from '../knit/things.js';
import { paintTrim, TRIM_ROWS } from '../knit/trim.js';
import { Surface } from '../knit/renderer.js';
import { clockAt } from '../strip.js';
import { now } from '../context.js';
import bagPhoto from '../art/hospital-bag.webp';
import { $, $$, bodyTemp, copy, esc, fromUnit, shortDate, soles, src, toUnit, toast, trims } from '../ui.js';

export const title = 'Check';
let step = 0, brought = null, answers = { emergency: [], feelings: [], tempC: null }, raw = '', saved = false;
export function resetCheck() { step = 0; answers = { emergency: [], feelings: [], tempC: null }; raw = ''; saved = false; if (brought != null) { answers.tempC = brought; raw = toUnit(brought).toFixed(1); brought = null; } }
/** Today hands over a temperature that needs a closer look. */
export const prefill = (tempC) => { brought = tempC; };

const ticks = (list, name, on) => `<div class="ticks">${list.map((x) => `<label class="tick"><input type="checkbox" name="${name}" value="${x.id}" ${on.includes(x.id) ? 'checked' : ''}><span><b>${x.label}</b></span></label>`).join('')}</div>`;
const read = (text) => { const c = fromUnit(parseFloat(text.replace(',', '.'))); return /^\d{2,3}([.,]\d+)?$/.test(text) && c >= 28 && c <= 44 ? Math.round(c * 100) / 100 : null; };

function ready() {
  const p = state.profile, packed = BAG.filter((b) => state.kit[b.id]).length;
  const checks = state.log.filter((e) => e.type === 'check').sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at)).slice(0, 4);
  return `<canvas class="trim" data-trim="hearts,#7c4437,#0f3f3a,#a81f3a" aria-hidden="true"></canvas>
  <section class="band pine"><div class="wrap"><h2>Ready, just in case</h2><p class="lead">Most checks end with a warm drink. For the others, it helps when this is done.</p>
    <div class="ready">
      <div class="tag felt pack"><img class="photo" src="${bagPhoto}" width="757" height="800" alt="" loading="lazy" decoding="async"><div><h3>A bag by the door</h3><p id="packed" role="status">${packed} of ${BAG.length} packed</p><div class="ticks">${BAG.map((b) => `<label class="tick"><input type="checkbox" data-bag="${b.id}" ${state.kit[b.id] ? 'checked' : ''}><span>${b.text}</span></label>`).join('')}</div><p class="small">This is our own packing list. Your hospital may have one too.</p></div></div>
      <div class="tag felt marigold"><h3>A card for your wallet</h3><div class="mini-card" aria-hidden="true"><b>I am having cancer treatment</b><span>Call my care team</span><em>${esc(p.phone) || '…'}</em></div><p>If you cannot explain, the card does: that you are in treatment, who to call, and which temperature is an emergency.</p><p>${p.phone ? `It already has your team’s number, ${esc(p.phone)}.` : '<b>Your team’s number is missing.</b> <a href="#/setup">Add it</a>, so the card can show it.'}</p><a class="btn night" href="#/card">Make my card</a></div>
      <div class="tag felt"><h3>Your last checks</h3>${checks.length ? `<ul class="past">${checks.map((e) => `<li><b>${shortDate(e.date)}</b><span>${RESULTS[e.result].title}${e.tempC != null ? `, ${bodyTemp(e.tempC)}` : ''}</span></li>`).join('')}</ul>` : '<p>Nothing saved yet. After a check you can keep the answer here.</p>'}<canvas id="calm" aria-hidden="true"></canvas><h3>Just cold, and tense?</h3><p>Sit down for a minute with a mitten that breathes.</p><a class="btn line" href="#/warm">Take a warm minute</a></div>
    </div></div></section>`;
}

export function render() {
  const p = state.profile, n = now(), tel = p.phone.replace(/[^\d+]/g, '');
  let body;
  if (step === 0) body = `<h1>Is any of this happening right now?</h1>${ticks(EMERGENCY, 'em', answers.emergency)}<p id="err" class="error" role="alert"></p><button class="btn red wide" id="next">None of these</button>`;
  else if (step === 1) body = `<h1>What is your temperature?</h1><p>Take it now if you can, even if you only feel cold.</p>
    <label>Temperature in °${p.unit}<input class="bigin" id="temp" inputmode="decimal" autocomplete="off" value="${esc(raw)}" placeholder="${toUnit(36.8).toFixed(1)}"></label><p id="err" class="error" role="alert"></p>
    <div class="row"><button class="btn red" id="next">Next</button><button class="btn line" id="notemp">I cannot take it</button><button class="btn line" id="back">Back</button></div>`;
  else if (step === 2) body = `<h1>What else do you notice?</h1><p>Tick all that apply.</p>${ticks(FEELINGS, 'fe', answers.feelings)}<div class="row"><button class="btn red" id="next">See the answer</button><button class="btn line" id="back">Back</button></div>`;
  else {
    const r = triage(answers, { feverC: p.feverC, inColdWindow: n.cycle?.inColdWindow }), em = emergencyNumber(p.place?.cc), urgent = r.result === 'emergency';
    const script = phoneScript(answers, { cycle: n.cycle, fmtTemp: bodyTemp });
    const team = tel ? `<a class="btn ${urgent ? 'line' : 'red'}" href="tel:${tel}">Call my team, ${esc(p.phone)}</a>` : urgent ? '' : `<p>You have not saved your team’s number. It is on your treatment card or paperwork.</p>`;
    body = `<h1>${RESULTS[r.result].title}</h1><ul class="why">${r.notes.map((x) => `<li>${esc(x.text)}${src(x.source)}</li>`).join('')}</ul>
      ${RESULTS[r.result].rank >= 2 ? `<div class="row">${urgent ? (em ? `<a class="btn red" href="tel:${em}">Call ${em}</a>` : '<p><b>Call your local emergency number.</b></p>') : ''}${team}</div>
      ${r.result === 'call' ? '<p>If you cannot reach them, go to the emergency department and say you are having cancer treatment. Ask before you take anything to bring a fever down.' + src('nciInfection') + '</p>' : ''}
      <h2>What to say</h2><blockquote id="script">${esc(script)}</blockquote><button class="btn line" id="copy">Copy the words</button>` : ''}
      ${r.result === 'warm' ? `<div class="row">${state.recheck > Date.now() ? `<p><b>Measure again at ${clockAt(state.recheck)}.</b> A label stays on screen until then.</p>` : '<button class="btn red" id="recheck">Remind me in 30 minutes</button>'}<a class="btn line" href="#/warm">Take a warm minute</a></div><p class="small">Keep Mitten open for the reminder. If you feel worse, do not wait for it.</p>` : ''}
      <div class="row end"><button class="btn line" id="save" ${saved ? 'disabled' : ''}>${saved ? 'Saved in diary' : 'Save in my diary'}</button><button class="btn line" id="again">Start again</button></div>`;
  }
  return `<section class="band red top room"><canvas id="room" class="scene" aria-hidden="true"></canvas><div class="wrap duo flip">
    <div><p class="steps">${step < 3 ? `Question ${step + 1} of 3` : 'Your answer'}</p>
      <div class="tag check">${body}</div>
      <p class="small">Mitten follows fixed rules from published patient guidance. It is not a diagnosis. If you are worried, call, whatever it says here.</p></div>
    <div class="visit"><div class="wall-thermo"><canvas id="thermo" role="img" aria-label="A knitted thermometer with a red mark at ${bodyTemp(Math.min(p.feverC, 38))}, where you call"></canvas></div><canvas id="nurse" role="img" aria-label="A knitted nurse writing on a clipboard"></canvas></div>
  </div></section>${ready()}`;
}

export function mount(root, go, rerender) {
  const to = (s) => { step = s; rerender('h1'); $('.steps').getBoundingClientRect().top < 0 && scrollTo(0, 0); };
  new Surface($('#nurse'), { cols: NURSE.cols, rows: NURSE.rows, animated: true, paint: paintNurse([...YARNS].reverse().map((y) => y.hex)) });
  new Surface($('#room'), { paint: paintRoom(soles('#nurse', '#room', NURSE)), stitch: innerWidth < 720 ? 7 : 10, animated: true });
  const thermo = new Surface($('#thermo'), { ...THERMO, animated: true, paint: paintThermo(() => ({ tempC: $('#temp') ? read($('#temp').value.trim()) : answers.tempC, fever: Math.min(state.profile.feverC, 38), unit: state.profile.unit })) });
  trims(Surface, paintTrim, TRIM_ROWS);
  new Surface($('#calm'), { cols: BREATH.cols, rows: BREATH.rows, animated: true, paint: paintBreath(() => {}) });
  $$('[data-bag]').forEach((b) => b.addEventListener('change', () => { state.kit[b.dataset.bag] = b.checked; save(); $('#packed').textContent = `${BAG.filter((x) => state.kit[x.id]).length} of ${BAG.length} packed`; }));
  $('#back')?.addEventListener('click', () => to(step - 1));
  if (step === 0) {
    const boxes = $$('[name=em]'), next = $('#next');
    const label = () => { next.textContent = boxes.some((b) => b.checked) ? 'Yes, get help' : 'None of these'; }; label();
    boxes.forEach((b) => b.addEventListener('change', label));
    next.onclick = () => { answers.emergency = boxes.filter((b) => b.checked).map((b) => b.value); to(answers.emergency.length ? 3 : 1); };
  } else if (step === 1) {
    const ok = () => {
      raw = $('#temp').value.trim(); const c = read(raw);
      if (c == null) { $('#err').textContent = `That does not look like a body temperature in °${state.profile.unit}. Example: ${toUnit(36.8).toFixed(1)}.`; $('#temp').focus(); return; }
      answers.tempC = c; to(2);
    };
    $('#temp').addEventListener('input', () => thermo.redraw());
    $('#next').onclick = ok; $('#temp').addEventListener('keydown', (e) => e.key === 'Enter' && ok());
    $('#notemp').onclick = () => { answers.tempC = null; raw = ''; to(2); };
  } else if (step === 2) {
    $('#next').onclick = () => { answers.feelings = $$('[name=fe]:checked').map((b) => b.value); saved = false; if (answers.tempC != null) { state.recheck = 0; save(); } to(3); };
  } else {
    $('#copy')?.addEventListener('click', () => copy($('#script').textContent));
    $('#recheck')?.addEventListener('click', () => { state.recheck = Date.now() + 30 * 60000; save(); rerender('#save'); });
    $('#again').onclick = () => { resetCheck(); rerender('h1'); };
    $('#save').onclick = () => {
      const n = now(), r = triage(answers, { feverC: state.profile.feverC, inColdWindow: n.cycle?.inColdWindow });
      addLog({ type: 'check', date: n.today, result: r.result, tempC: answers.tempC, signs: [...answers.emergency, ...answers.feelings] }); saved = true; toast('Saved'); rerender('#again');
    };
  }
}
