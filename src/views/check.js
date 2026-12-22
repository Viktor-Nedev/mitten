import { state, addLog } from '../lib/store.js';
import { EMERGENCY, FEELINGS, RESULTS, emergencyNumber, phoneScript, triage } from '../lib/check.js';
import { now } from '../context.js';
import { $, $$, bodyTemp, copy, esc, fromUnit, src, toUnit, toast } from '../ui.js';

export const title = 'Check';
let step = 0, answers = { emergency: [], feelings: [], tempC: null }, raw = '', saved = false;
export function resetCheck() { step = 0; answers = { emergency: [], feelings: [], tempC: null }; raw = ''; saved = false; }

const ticks = (list, name, on) => `<div class="ticks">${list.map((x) => `<label class="tick"><input type="checkbox" name="${name}" value="${x.id}" ${on.includes(x.id) ? 'checked' : ''}><span><b>${x.label}</b></span></label>`).join('')}</div>`;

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
      <div class="row end"><button class="btn line" id="save" ${saved ? 'disabled' : ''}>${saved ? 'Saved in diary' : 'Save in my diary'}</button><button class="btn line" id="again">Start again</button></div>`;
  }
  return `<section class="band red top full"><div class="wrap narrow">
    <p class="steps">${step < 3 ? `Question ${step + 1} of 3` : 'Your answer'}</p>
    <div class="tag check">${body}</div>
    <p class="small">Mitten follows fixed rules from published patient guidance. It is not a diagnosis. If you are worried, call, whatever it says here.</p>
  </div></section>`;
}

export function mount(root, go, rerender) {
  const to = (s) => { step = s; rerender('h1'); };
  $('#back')?.addEventListener('click', () => to(step - 1));
  if (step === 0) {
    const boxes = $$('[name=em]'), next = $('#next');
    const label = () => { next.textContent = boxes.some((b) => b.checked) ? 'Yes, get help' : 'None of these'; }; label();
    boxes.forEach((b) => b.addEventListener('change', label));
    next.onclick = () => { answers.emergency = boxes.filter((b) => b.checked).map((b) => b.value); to(answers.emergency.length ? 3 : 1); };
  } else if (step === 1) {
    const ok = () => {
      raw = $('#temp').value.trim(); let v = parseFloat(raw.replace(',', '.'));
      let c = fromUnit(v);
      if (!/^\d{2,3}([.,]\d+)?$/.test(raw) || c < 28 || c > 44) { $('#err').textContent = `That does not look like a body temperature in °${state.profile.unit}. Example: ${toUnit(36.8).toFixed(1)}.`; $('#temp').focus(); return; }
      answers.tempC = Math.round(c * 100) / 100; to(2);
    };
    $('#next').onclick = ok; $('#temp').addEventListener('keydown', (e) => e.key === 'Enter' && ok());
    $('#notemp').onclick = () => { answers.tempC = null; raw = ''; to(2); };
  } else if (step === 2) {
    $('#next').onclick = () => { answers.feelings = $$('[name=fe]:checked').map((b) => b.value); saved = false; to(3); };
  } else {
    $('#copy')?.addEventListener('click', () => copy($('#script').textContent));
    $('#again').onclick = () => { resetCheck(); rerender('h1'); };
    $('#save').onclick = () => {
      const n = now(), r = triage(answers, { feverC: state.profile.feverC, inColdWindow: n.cycle?.inColdWindow });
      addLog({ type: 'check', date: n.today, result: r.result, tempC: answers.tempC, signs: [...answers.emergency, ...answers.feelings] }); saved = true; toast('Saved'); rerender('#again');
    };
  }
}
