import { state, save } from '../lib/store.js';
import { emergencyNumber } from '../lib/check.js';
import { THING, paintThing } from '../knit/things.js';
import { Surface } from '../knit/renderer.js';
import { now } from '../context.js';
import { $, bodyTemp, esc, shortDate, src } from '../ui.js';

export const title = 'My card';

/** What the card says, in the order it is needed. */
function facts() {
  const p = state.profile, c = state.card, em = emergencyNumber(p.place?.cc), f = p.flags, n = now();
  return {
    name: c.name || '',
    call: p.phone, em,
    lines: [
      `A temperature of ${bodyTemp(Math.min(p.feverC, 38))} or higher needs medical help at once.`,
      ...(n.cycle ? [`Last treatment: ${shortDate(p.lastTreatment)} ${p.lastTreatment.slice(0, 4)}.`] : []),
      ...(f.cold ? ['Cold air, cold drinks and cold objects can hurt me.'] : []),
      ...(f.bruise ? ['I bruise and bleed easily.'] : []),
      ...(c.allergy ? [`Allergies and medicines: ${c.allergy}`] : []),
      ...(c.contact ? [`Please also call: ${c.contact}`] : []),
    ],
  };
}
const card = () => {
  const x = facts();
  return `<p class="wallet-name">${esc(x.name) || '&nbsp;'}</p><h2>I am having cancer treatment</h2>
    <p class="wallet-call"><span>Call my care team, day or night</span><b>${esc(x.call) || 'number missing'}</b></p>
    <ul>${x.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>${x.em ? `<p class="wallet-em">Emergency: <b>${x.em}</b></p>` : ''}`;
};

export function render() {
  const c = state.card;
  return `<section class="band marigold top full"><div class="wrap duo card-duo">
    <div class="wallet-hold"><div class="wallet" id="wallet">${card()}</div><canvas id="card-mitten" aria-hidden="true"></canvas></div>
    <div><h1>A card that speaks for you</h1><p class="lead">For the days when explaining is too much. Keep it on your lock screen or in your wallet.</p>
      <form class="tag felt" id="fields"><p>All of these are optional, and they stay on this device.</p>
        <label>Your name<input name="name" maxlength="50" autocomplete="off" value="${esc(c.name)}"></label>
        <label>Someone to call as well<input name="contact" maxlength="70" autocomplete="off" value="${esc(c.contact)}" placeholder="Ana, 555 0199"></label>
        <label>Allergies and important medicines<input name="allergy" maxlength="120" autocomplete="off" value="${esc(c.allergy)}"></label></form>
      <div class="row"><button class="btn red" id="png">Save as a picture</button><button class="btn white" id="print">Print it</button><a class="btn white" href="#/setup">Change number or dates</a></div>
      <p class="small">On a lock screen anyone who picks up your phone can read it. Ask your team what they want it to say.${src('cdcFever')}</p></div>
  </div></section>`;
}

/** The same card as a tall picture for a phone's lock screen, with room for the clock at the top. */
function picture() {
  const W = 1080, H = 2100, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), x = facts();
  const D = "Caprasimo, Georgia, serif", B = "'Atkinson Hyperlegible Next Variable', Verdana, sans-serif";
  g.fillStyle = '#a81f3a'; g.fillRect(0, 0, W, H); g.fillStyle = '#c0385380';
  for (let y = 0; y < H; y += 36) for (let i = 0; i < W; i += 36) if (((i + y) / 36) % 2) g.fillRect(i, y, 18, 18);
  const top = 620; g.textBaseline = 'alphabetic';
  /** Lays the text out; the first pass only measures, so the card fits what is on it. */
  const pass = (draw) => {
    let y = top + 122;
    const write = (text, font, lh, ink = '#221a38') => { g.font = font; g.fillStyle = ink; let line = ''; const out = () => { if (draw) g.fillText(line, 135, y); y += lh; }; for (const w of text.split(/\s+/)) { if (line && g.measureText(`${line} ${w}`).width > W - 270) { out(); line = w; } else line = line ? `${line} ${w}` : w; } out(); };
    if (x.name) { write(x.name, `700 46px ${B}`, 58); y += 38; }
    write('I am having cancer treatment', `400 78px ${D}`, 88); y += 14;
    write('Call my care team, day or night', `700 40px ${B}`, 78, '#a81f3a'); write(x.call || 'number missing', `400 76px ${D}`, 88, '#a81f3a'); y += 16;
    for (const l of x.lines) { write(l, `600 38px ${B}`, 48); y += 18; }
    if (x.em) { y += 14; write(`Emergency: ${x.em}`, `800 48px ${B}`, 60); }
    return y - top + 10;
  };
  const h = pass(false);
  g.fillStyle = '#fbfcff'; g.beginPath(); g.roundRect(60, top, W - 120, h, 40); g.fill();
  g.strokeStyle = '#b9bfda'; g.lineWidth = 5; g.setLineDash([20, 14]); g.beginPath(); g.roundRect(84, top + 24, W - 168, h - 48, 26); g.stroke();
  pass(true);
  return c;
}

export function mount() {
  new Surface($('#card-mitten'), { ...THING, paint: paintThing('gloves') });
  const form = $('#fields'); form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', () => { state.card = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()])); save(); $('#wallet').innerHTML = card(); });
  $('#print').onclick = () => print();
  $('#png').onclick = () => picture().toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mitten-card.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
}
