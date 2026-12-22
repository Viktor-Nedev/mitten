import { Surface } from '../knit/renderer.js';
import { makeScene, timeOfDay } from '../knit/scene.js';
import { DOLL, paintDoll } from '../knit/doll.js';
import { SCARF, paintScarf, scarfRows } from '../knit/scarf.js';
import { exampleForecast, blankProfile, hasSaved } from '../lib/store.js';
import { scarfDays } from '../lib/scarf.js';
import { addDays, localToday } from '../lib/cycle.js';
import { $, src } from '../ui.js';

export const title = 'Mitten';
export function render() {
  return `
  <section class="hero">
    <canvas class="scene" id="w-scene" role="img" aria-label="A knitted winter landscape: snow falling on pine hills and a red cabin"></canvas>
    <div class="tag hero-tag">
      <h1>Winter is harder during cancer treatment</h1>
      <p>Mitten reads the forecast, your treatment day and your side effects, and gives you one plain answer: go, wrap up, or stay in.</p>
      <div class="row">${hasSaved() ? '<a class="btn red" href="#/today" data-act="mine">Open my Mitten</a>' : '<a class="btn red" href="#/setup">Set up mine</a>'}<button class="btn line" data-act="example">Try an example</button></div>
      <p class="small">No account. What you enter stays on this device.</p>
    </div>
  </section>
  <section class="band plum">
    <div class="wrap facts">
      <h2>The same cold day is not the same for everyone</h2>
      <div><p class="huge">5 days</p><p>How long patients are told to avoid cold air, cold drinks and cold objects after each dose of oxaliplatin.${src('medline')}</p></div>
      <div><p class="huge">38°C</p><p>The fever line at which someone in chemo should call at once. A chill from fever is easy to blame on the weather.${src('cdcFever')}</p></div>
      <div><p class="huge">Numb</p><p>Hands that feel less may not notice frostbite, a hot tap or an icy step.${src('nciNerve')}</p></div>
    </div>
  </section>
  <section class="band marigold"><div class="wrap duo">
    <div class="doll-box"><canvas id="w-doll" role="img" aria-label="A knitted person in a hat, scarf, mittens, coat and boots, holding a flask"></canvas></div>
    <div><h2>It finds the gentlest hour, and dresses you for it</h2>
      <p class="lead">Need to get to the pharmacy? Say how long it takes. Mitten looks through the days ahead and picks the kindest time. Every item of clothing comes with its reason.</p>
      <h3>Is it the cold, or is it a call?</h3><p>Three short questions sort a chilly evening from a possible fever, and write down what to say on the phone.</p>
      <h3>A house without cold traps</h3><p>The fridge, the tap, the keys. Go room by room and swap what hurts.</p></div>
  </div></section>
  <section class="band sky"><div class="wrap duo flip">
    <div><h2>Your winter becomes a scarf</h2>
      <p class="lead">Knitters have long made “temperature blankets”, one stripe for each day’s weather. Yours also marks treatments and hard days. Show it to your care team, or give the pattern to someone who knits.</p>
      <div class="row"><a class="btn red" href="#/setup">Set up mine</a><button class="btn line" data-act="example">Try an example</button></div></div>
    <div class="scarf-peek"><canvas id="w-scarf" role="img" aria-label="A striped knitted scarf, each stripe one winter day"></canvas></div>
  </div></section>`;
}
export function mount() {
  new Surface($('#w-scene'), { paint: makeScene(() => ({ time: innerWidth < 720 ? 'dusk' : timeOfDay(16), snow: 1, wind: 12, lit: true })), stitch: innerWidth < 720 ? 7 : 11, animated: true, touch: true });
  new Surface($('#w-doll'), { paint: paintDoll(new Set(['hat', 'scarf', 'gloves', 'coat', 'boots', 'flask'])), ...DOLL, animated: true });
  const today = localToday(), last = addDays(today, -2);
  const days = scarfDays(exampleForecast().days, today, { ...blankProfile(), lastTreatment: last, treatments: [addDays(last, -14), addDays(last, -28)] });
  const c = $('#w-scarf'); c.style.aspectRatio = `${SCARF.cols} / ${scarfRows(days) * 0.86}`;
  new Surface(c, { paint: paintScarf(days), cols: SCARF.cols, rows: scarfRows(days) });
}
