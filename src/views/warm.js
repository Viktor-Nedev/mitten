import { state } from '../lib/store.js';
import { emergencyNumber } from '../lib/check.js';
import { BREATH, paintBreath, paintThing, THING } from '../knit/things.js';
import { paintTrim, TRIM_ROWS } from '../knit/trim.js';
import { Surface } from '../knit/renderer.js';
import armchair from '../art/armchair.webp';
import { $, $$, src, trims } from '../ui.js';

export const title = 'A warm minute';
const WAYS = [
  ['flask', 'Something warm to drink', 'Warm, not hot, if your mouth or throat is sore or cold-sensitive.'],
  ['gloves', 'Dry layers, one more than you think', 'Change damp socks and gloves first.'],
  ['thermo', 'No heat pads on numb skin', 'You may not feel a burn. Test water with your elbow, or ask someone to.', 'nciNerve'],
  ['phone', 'Still shivering?', 'Take your temperature. During treatment a chill can be a fever.', 'cdcFever'],
];

export function render() {
  const em = emergencyNumber(state.profile.place?.cc);
  return `<section class="breath-band"><div class="wrap duo even">
      <div class="breath"><canvas id="breath" role="img" aria-label="A knitted mitten that slowly grows and shrinks, like a breath"></canvas></div>
      <div><h1>A warm minute</h1><p class="lead">Sit down and rest your hands. Breathe in while the mitten grows, and out, a little longer, while it shrinks.</p>
        <p class="breath-word" id="word" aria-hidden="true">Breathe in</p><p id="count" class="small" aria-hidden="true"></p>
        <p>This is a rest, not a treatment. Stop if it feels uncomfortable. Slow breathing can help when being tense makes breathing harder.${src('macBreath')}</p>
        <div class="tag felt red-felt"><h2>Hard to breathe, or a tight throat?</h2><p>Do not wait and breathe through it. Get help now.</p><div class="row">${em ? `<a class="btn white" href="tel:${em}">Call ${em}</a>` : '<b>Call your local emergency number.</b>'}<a class="btn white" href="#/check">Check my signs</a></div></div></div>
    </div></section>
  <canvas class="trim" data-trim="flakes,#12143f,#8fc1ee,#a81f3a" aria-hidden="true"></canvas>
  <section class="band sky"><div class="wrap duo even seat"><img class="photo" src="${armchair}" width="778" height="800" alt="" loading="lazy" decoding="async"><div><h2>Then warm up slowly</h2><ul class="ways">${WAYS.map(([icon, t, d, s]) => `<li class="tag felt"><i class="tile"><canvas data-thing="${icon}"></canvas></i><div><h3>${t}</h3><p>${d}${src(s)}</p></div></li>`).join('')}</ul></div></div></section>`;
}

export function mount() {
  let shown = '';
  new Surface($('#breath'), { cols: BREATH.cols, rows: BREATH.rows, animated: true, paint: paintBreath((b, still) => {
    const text = still ? 'In slowly, out slower' : b.inn ? 'Breathe in' : 'Breathe out'; if (text === shown) return; shown = text;
    const word = $('#word'); if (!word) return; word.textContent = text; $('#count').textContent = still ? 'About six breaths make a minute.' : b.round < 6 ? `Breath ${b.round + 1} of 6` : 'That was a minute. Stay as long as you like.';
  }) });
  $$('[data-thing]').forEach((c) => new Surface(c, { ...THING, paint: paintThing(c.dataset.thing) }));
  trims(Surface, paintTrim, TRIM_ROWS);
}
