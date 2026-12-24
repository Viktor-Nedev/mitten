import { Surface, isStill } from '../knit/renderer.js';
import { makeScene, timeOfDay } from '../knit/scene.js';
import { DOLL, paintDoll } from '../knit/doll.js';
import { BIG, DAYS, LOOP, paintMitten } from '../knit/mitten.js';
import { ICON, paintFever, paintIce, paintIcon, paintNumb, SWATCH } from '../knit/swatch.js';
import { paintTrim, TRIM_ROWS } from '../knit/trim.js';
import { SCARF, paintScarf, scarfRows } from '../knit/scarf.js';
import { exampleForecast, blankProfile, hasSaved } from '../lib/store.js';
import { scarfDays } from '../lib/scarf.js';
import { addDays, localToday } from '../lib/cycle.js';
import { $, $$, src } from '../ui.js';
import basket from '../art/yarn-basket.webp';
import mug from '../art/tea-mug.webp';
import pines from '../art/felt-pines.webp';
import rod from '../art/knitting-needle.webp';
import threaded from '../art/needle-thread.webp';
import wood from '../art/button-wood.webp';
import oak from '../art/button-oak.webp';
import berry from '../art/button-berry.webp';
import mari from '../art/button-mari.webp';
import sky from '../art/button-sky.webp';
import cream from '../art/button-cream.webp';

export const title = 'Mitten';
const GEAR = [
  ['boots', 'Boots', 'Good soles help when your feet feel less.'],
  ['coat', 'Coat', 'Layers, so you can take one off if you warm up.'],
  ['scarf', 'Scarf', 'Breathing through it takes the edge off cold air.'],
  ['hat', 'Hat', 'A bare scalp feels cold and wind more.'],
  ['gloves', 'Mittens', 'On before you open the door. Cold handles can hurt.'],
  ['flask', 'Flask', 'Something warm to hold and sip.'],
];
const start = () => (hasSaved() ? '<a class="btn white" href="#/today" data-act="mine">Open my Mitten</a>' : '<a class="btn white" href="#/setup">Set up mine</a>');
const trim = (id) => `<canvas class="trim" id="${id}" aria-hidden="true"></canvas>`;
const swatch = (id, label) => `<div class="swatch"><canvas id="${id}" role="img" aria-label="${label}"></canvas></div>`;
const feature = (icon, knob, h, p) => `<li><div class="patch"><canvas data-icon="${icon}" aria-hidden="true"></canvas>${art(knob, 'knob', 120, 120)}</div><div><h3>${h}</h3><p>${p}</p></div></li>`;
const art = (file, cls, w, h) => `<img class="${cls}" src="${file}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`;
const BUTTONS = [mari, sky, cream];

export function render() {
  return `
  <section class="hero banner">
    <h1 class="sr">Mitten</h1>
    <canvas class="scene" id="w-scene" role="img" aria-label="The word Mitten knitted into a winter sky, over snowy pine hills and a red cabin"></canvas>
  </section>
  <section class="band berry intro"><div class="wrap duo flip">
    <div>
      <h2 class="big">Winter is harder during cancer treatment</h2>
      <div class="sew" aria-hidden="true"><i></i>${art(threaded, 'threaded', 360, 81)}</div>
      <p class="lead">Mitten reads the forecast, your treatment day and your side effects, and gives you one plain answer: go, wrap up, or stay in.</p>
      <div class="row">${start()}<button class="btn ghost" data-act="example">Try an example</button></div>
      <p class="small">No account. What you enter stays on this device.</p>
    </div>
    <div class="answer">
      <canvas id="w-mitten" role="img" aria-label="A big knitted mitten. A temperature, a treatment day and a side effect drop in, and it knits an answer"></canvas>
      <div class="days" role="group" aria-label="Example days">${DAYS.map((d, i) => `<button data-day="${i}" aria-pressed="${!i}">${art(BUTTONS[i], 'knob', 120, 120)}<span>${d.temp}, day ${d.day}, ${d.feel}</span><b>${d.answer}</b></button>`).join('')}</div>
    </div>
  </div></section>
  ${trim('t-1')}
  <section class="band plum">
    <div class="wrap">
      <h2>The same cold day is not the same for everyone</h2>
      <div class="facts">
        <svg class="rope" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 6Q200 62 400 24T800 24T1220 6" fill="none" stroke="#ffc9cf" stroke-width="5" vector-effect="non-scaling-stroke"/></svg>
        <div>${swatch('s-ice', 'A knitted iced drink with five squares filling in')}<p class="huge">5 days</p><p>How long patients are told to avoid cold air, cold drinks and cold objects after each dose of oxaliplatin.${src('medline')}</p></div>
        <div>${swatch('s-fever', 'A knitted thermometer rising to a marked line')}<p class="huge">38°C</p><p>The fever line at which someone in chemo should call at once. A chill from fever is easy to blame on the weather.${src('cdcFever')}</p></div>
        <div>${swatch('s-numb', 'A knitted hand with fingertips turning blue')}<p class="huge">Numb</p><p>Hands that feel less may not notice frostbite, a hot tap or an icy step.${src('nciNerve')}</p></div>
      </div>
    </div>
  </section>
  ${trim('t-2')}
  <section class="band marigold"><div class="wrap duo">
    <div>
      <div class="doll-box"><canvas id="w-doll" role="img" aria-label="A knitted person who puts on the clothes you choose"></canvas><div class="mug"><svg viewBox="0 0 100 60" aria-hidden="true"><path d="M30 58c-12-16 12-26 0-44M52 58c-12-18 12-30 0-52M74 58c-12-16 12-26 0-44"/></svg>${art(mug, '', 420, 381)}</div></div>
      <div class="gear" role="group" aria-label="Dress the doll">${GEAR.map(([id, name]) => `<button data-gear="${id}" aria-pressed="false">${name}</button>`).join('')}</div>
      <p class="gear-why" aria-live="polite">Tap a piece to put it on or take it off.</p>
    </div>
    <div><h2>It finds the gentlest hour, and dresses you for it</h2>
      <ul class="patches">
        ${feature('clock', wood, 'The kindest time to go', 'Need to get to the pharmacy? Say how long it takes. Mitten looks through the days ahead, and every item of clothing comes with its reason.')}
        ${feature('phone', berry, 'Is it the cold, or is it a call?', 'Three short questions sort a chilly evening from a possible fever, and write down what to say on the phone.')}
        ${feature('house', oak, 'A house without cold traps', 'The fridge, the tap, the keys. Go room by room and swap what hurts.')}
      </ul></div>
  </div></section>
  ${trim('t-3')}
  <section class="band sky scarf-band"><div class="wrap duo flip">
    <div><h2>Your winter becomes a scarf</h2>
      <p class="lead">Knitters have long made “temperature blankets”, one stripe for each day’s weather. Yours also marks treatments and hard days. Show it to your care team, or give the pattern to someone who knits.</p>
      <div class="row">${start().replace('white', 'red')}<button class="btn line" data-act="example">Try an example</button></div>${art(basket, 'basket', 760, 608)}</div>
    <div class="needlework">${art(rod, 'needles', 800, 83)}<div class="scarf-peek"><canvas id="w-scarf" role="img" aria-label="A striped scarf being knitted, each stripe one winter day"></canvas></div></div>
  </div></section>
  <section class="hero finale"><canvas class="scene" id="w-end" role="img" aria-label="Night over the same hills, with the words Stay warm knitted into the sky"></canvas>${art(pines, 'pines', 1920, 645)}</section>`;
}

export function mount() {
  const small = innerWidth < 720;
  const scene = (id, o, stitch) => new Surface($(id), { paint: makeScene(() => o), stitch, animated: true, touch: true });
  scene('#w-scene', { time: small ? 'dusk' : timeOfDay(16), snow: 1, wind: 12, lit: true, word: 'Mitten' }, small ? 5 : 10);
  scene('#w-end', { time: 'night', snow: 0.8, wind: 8, lit: true, word: 'Stay warm', center: true, wordWidth: 0.46, wordAt: 0.27, hem: false, empty: true }, small ? 5 : 9);

  // the big mitten: runs through the three days until someone picks one
  let day = 0, from = 1, began = 0, now = 0;
  const pressed = () => $$('[data-day]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.day) === day)));
  const mitten = new Surface($('#w-mitten'), { ...BIG, animated: true, paint: paintMitten((frame) => {
    now = frame;
    if (!isStill() && frame - began > LOOP) { from = day; day = (day + 1) % DAYS.length; began = frame; pressed(); }
    return { from, to: day, t: frame - began };
  }) });
  $$('[data-day]').forEach((b) => b.addEventListener('click', () => { from = day; day = Number(b.dataset.day); began = now; pressed(); mitten.redraw(); }));

  new Surface($('#s-ice'), { ...SWATCH, paint: paintIce, animated: true });
  new Surface($('#s-fever'), { ...SWATCH, paint: paintFever, animated: true });
  new Surface($('#s-numb'), { ...SWATCH, paint: paintNumb, animated: true });
  const T = { 't-1': ['hearts', '#a81f3a', '#3c2154', '#f6b32e', '#a81f3a'], 't-2': ['pines', '#3c2154', '#f6b32e', '#1f7a6a', '#fbfcff'], 't-3': ['zigzag', '#f6b32e', '#8fc1ee', '#c22b22', '#fbfcff'] };
  for (const [id, args] of Object.entries(T)) new Surface($(`#${id}`), { paint: paintTrim(...args), stitch: small ? 7 : 10, rows: TRIM_ROWS });
  const ink = { '#': '#fbfcff', o: '#8fc1ee', x: '#f6b32e' };
  const bg = { clock: '#a81f3a', phone: '#1c5a4e', house: '#3c2154' };
  $$('[data-icon]').forEach((c) => new Surface(c, { ...ICON, paint: paintIcon(c.dataset.icon, bg[c.dataset.icon], ink) }));

  // the doll dresses itself once, then it is yours
  const on = new Set(); let mine = false;
  const wear = () => $$('[data-gear]').forEach((b) => b.setAttribute('aria-pressed', String(on.has(b.dataset.gear))));
  const paint = paintDoll(on);
  const doll = new Surface($('#w-doll'), { ...DOLL, animated: true, paint: (g) => {
    const n = g.still ? GEAR.length : Math.floor(g.frame / 7);
    if (!mine && on.size < Math.min(n, GEAR.length)) { GEAR.slice(0, n).forEach(([id]) => on.add(id)); wear(); }
    paint(g);
  } });
  $$('[data-gear]').forEach((b) => b.addEventListener('click', () => {
    mine = true; const id = b.dataset.gear;
    if (!on.delete(id)) { on.add(id); $('.gear-why').textContent = GEAR.find(([g]) => g === id)[2]; }
    wear(); doll.redraw();
  }));

  const today = localToday(), last = addDays(today, -2);
  const days = scarfDays(exampleForecast().days, today, { ...blankProfile(), lastTreatment: last, treatments: [addDays(last, -14), addDays(last, -28)] });
  const c = $('#w-scarf'), rows = scarfRows(days), whole = paintScarf(days); c.style.aspectRatio = `${SCARF.cols} / ${rows * 0.86}`;
  new Surface(c, { cols: SCARF.cols, rows, animated: true, paint: (g) => {
    const left = g.still ? 0 : Math.max(0, rows - 14 - g.frame);
    g.ctx.save(); g.ctx.translate(0, -left); whole(g); g.ctx.restore();
  } });

  const sew = $('.sew');
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { sew.classList.add('on'); io.disconnect(); } }, { threshold: 1 }).observe(sew);
}
