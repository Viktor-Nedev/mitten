import { Surface, isStill } from '../knit/renderer.js';
import { makeScene, timeOfDay } from '../knit/scene.js';
import { NURSE, paintNurse, paintRoom } from '../knit/clinic.js';
import { GEAR_ICON, paintGear, paintYard } from '../knit/gear.js';
import { DOLL, paintDoll } from '../knit/doll.js';
import { BIG, DAYS, LOOP, paintMitten } from '../knit/mitten.js';
import { ICON, paintBattery, paintFever, paintHair, paintIce, paintIcon, paintNumb, paintSkin, SWATCH } from '../knit/swatch.js';
import { paintTrim, TRIM_ROWS } from '../knit/trim.js';
import { SCARF, paintScarf, scarfRows } from '../knit/scarf.js';
import { exampleForecast, blankProfile, hasSaved } from '../lib/store.js';
import { ROWS_PER_DAY, scarfDays } from '../lib/scarf.js';
import { addDays, localToday } from '../lib/cycle.js';
import { $, $$, deg, src } from '../ui.js';
import mug from '../art/tea-mug.webp';
import pines from '../art/felt-pines.webp';
import appToday from '../art/app-today.webp';
import appCheck from '../art/app-check.webp';


export const title = 'Mitten';
/** What the doll wears, the side effect it answers, and why. */
const GEAR = [
  ['boots', 'Boots', 'Numb feet', 'Good soles help when your feet feel less.'],
  ['coat', 'Coat', 'Every cold day', 'Layers, so you can take one off if you warm up.'],
  ['scarf', 'Scarf', 'Throat tightness', 'Breathing through it takes the edge off cold air.'],
  ['hat', 'Hat', 'Hair loss', 'A bare scalp feels cold and wind more.'],
  ['gloves', 'Mittens', 'Cold or numb hands', 'On before you open the door. Cold handles can hurt.'],
  ['flask', 'Flask', 'No cold drinks', 'Something warm to hold and sip.'],
];
const start = (cls) => (hasSaved() ? `<a class="btn ${cls}" href="#/today" data-act="mine">Open my Mitten</a>` : `<a class="btn ${cls}" href="#/setup">Set up mine</a>`);
const trim = (id) => `<canvas class="trim" id="${id}" aria-hidden="true"></canvas>`;
const art = (file, cls, w, h, alt = '') => `<img class="${cls}" src="${file}" width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async">`;
const feature = (icon, h, p) => `<li><canvas data-icon="${icon}" aria-hidden="true"></canvas><div><h3>${h}</h3><p>${p}</p></div></li>`;
/** Each side effect: its picture, what winter does to it, what the app does about it, and the source. */
const EFFECTS = [
  ['ice', paintIce, 'Cold hurts', 'After each dose of oxaliplatin, patients are told to avoid cold air, cold drinks and cold objects for five days.', 'Counts the days and is stricter while they last.', 'medline'],
  ['numb', paintNumb, 'Numb hands and feet', 'They may not notice frostbite, a hot tap or an icy step.', 'Warns you about frost and ice, and says what to wear.', 'nciNerve'],
  ['fever', paintFever, 'Infection risk', 'A shiver is easy to blame on the weather. During chemo, 38°C means call at once.', 'Asks three questions and writes down what to say.', 'cdcFever'],
  ['tired', paintBattery, 'Deep tiredness', 'With anemia, a short walk in the cold can take all you have.', 'Finds the gentlest hour and reminds you to plan a warm place to sit.', 'nciAnemia'],
  ['hair', paintHair, 'Hair loss', 'A bare scalp feels cold and wind more, even indoors.', 'Watches the wind and puts a soft hat on your list.', 'macHair'],
  ['skin', paintSkin, 'Sore skin', 'Cold, dry air is hard on it, and treated skin can burn in winter sun too.', 'Adds moisturiser, and SPF when the sun is strong enough.', 'macSkin'],
];
const effect = ([id, , name, winter, help, source]) => `<li>
  <div class="swatch"><canvas id="s-${id}" aria-hidden="true"></canvas></div>
  <div><h3>${name}</h3><p>${winter}${src(source)}</p><p class="helps"><b>Mitten:</b> ${help}</p></div></li>`;

export function render() {
  return `
  <section class="hero banner">
    <canvas class="scene" id="w-scene" role="img" aria-label="The word Mitten knitted into a winter sky, over snowy pine hills and a red cabin"></canvas>
    <div class="tag felt plum promise"><h1><span class="sr">Mitten: </span>A winter companion for people in cancer treatment</h1>
      <div class="row"><button class="btn red" data-act="example">Try an example</button>${start('white')}</div></div>
  </section>
  <section class="band berry intro"><div class="wrap duo flip">
    <div>
      <p class="when">Day 2 after chemo. −4° outside.</p>
      <h2 class="big">The door handle stings. The air tightens your throat.</h2>
      <p class="lead">Is it safe to walk to the pharmacy? A weather app does not know what day of treatment it is. The hospital leaflet does not know the weather.</p>
      <p class="lead">Mitten knows both. It reads the forecast, your treatment day and your side effects, and gives you one plain answer.</p>
      <p class="why-knit"><b>Why a mitten?</b> With some chemo, touching cold things hurts. And a hat or a scarf is what people knit for someone in treatment.${src('medline')}</p>
    </div>
    <div class="answer">
      <canvas id="w-mitten" role="img" aria-label="A big knitted mitten. A temperature, a treatment day and a side effect drop in, and it knits an answer"></canvas>
      <div class="days" role="group" aria-label="Example days">${DAYS.map((d, i) => `<button data-day="${i}" aria-pressed="${!i}"><span>${d.temp}, day ${d.day}, ${d.feel}</span><b>${d.answer}</b></button>`).join('')}</div>
    </div>
  </div></section>
  ${trim('t-1')}
  <section class="band plum"><div class="wrap">
    <h2>What treatment does to winter</h2>
    <p class="lead">The same cold day is not the same for everyone. Tell Mitten which of these you have.</p>
    <ul class="effects">${EFFECTS.map(effect).join('')}</ul>
  </div></section>
  ${trim('t-2')}
  <section class="band marigold"><div class="wrap duo product">
    <div><h2>One answer for today, with the reasons</h2>
      <ul class="patches">
        ${feature('clock', 'The kindest time to go', 'Need to get to the pharmacy? Say how long it takes, and Mitten looks through the days ahead.')}
        ${feature('phone', 'Is it the cold, or is it a call?', 'Three short questions sort a chilly evening from a possible fever, and write down what to say on the phone.')}
        ${feature('house', 'A home without cold traps', 'The fridge, the tap, the keys. Go room by room and swap what hurts.')}
      </ul>
      <div class="row"><button class="btn red" data-act="example">Try an example</button></div>
      <p class="small">No account. What you enter stays on this device.</p></div>
    <div class="screens">${art(appToday, 'app-wide', 1100, 760, 'The Today screen: minus four degrees, day 2 after treatment, and the advice to stay in with its reasons')}${art(appCheck, 'app-phone', 390, 760, 'The Check screen on a phone: call your care team now, with a call button and the words to say')}</div>
  </div></section>
  ${trim('t-4')}
  <section class="band sky yard"><canvas id="w-yard" class="scene" aria-hidden="true"></canvas><div class="wrap duo">
    <div class="doll-box"><canvas id="w-doll" role="img" aria-label="A knitted person who puts on the clothes you choose"></canvas><div class="mug"><svg viewBox="0 0 100 60" aria-hidden="true"><path d="M30 58c-12-16 12-26 0-44M52 58c-12-18 12-30 0-52M74 58c-12-16 12-26 0-44"/></svg>${art(mug, '', 420, 381)}</div></div>
    <div class="tag felt cream closet"><h2>Dressed for your side effects, not only for the weather</h2>
      <p>Every item answers something treatment does. Tap a piece to put it on or take it off.</p>
      <div class="gear" role="group" aria-label="Dress the doll">${GEAR.map(([id, name, effect]) => `<button data-gear="${id}" aria-pressed="false"><i class="tile"><canvas data-gear-icon="${id}" aria-hidden="true"></canvas></i><span><b>${name}</b><small>${effect}</small></span></button>`).join('')}</div>
      <p class="gear-why"></p></div>
  </div></section>
  ${trim('t-3')}
  <section class="band pine scarf-band"><canvas id="w-room" class="scene" aria-hidden="true"></canvas><div class="wrap duo even">
    <div><h2>A diary your care team can read at a glance</h2>
      <p class="lead">Note how the cold felt, and each day becomes a stripe in the colour of its weather. Treatments and hard days are marked, so a pattern is easy to see at your next appointment.</p>
      <div class="tag felt marigold sample"><b>For your care team</b> <small>(example)</small>
        <ul><li><span>Day 1</span>Cold sensation: sharp, outside, felt like 9°</li><li><span>Day 8</span>Cold sensation: not at all, outside, felt like 1°</li></ul></div>
      <p class="lead">What you write can only make the advice more careful, never less.</p></div>
    <div class="visit">
      <div class="hung"><canvas id="w-scarf" role="img" aria-label="A striped knitted scarf, each stripe one winter day, with treatment days and painful days marked"></canvas><ul class="notes"></ul></div>
      <canvas id="w-nurse" role="img" aria-label="A knitted nurse reading the diary on a clipboard"></canvas>
    </div>
  </div></section>
  ${trim('t-5')}
  <section class="hero finale"><canvas class="scene" id="w-end" role="img" aria-label="Night over a snowy forest, with the words Stay warm knitted into the sky"></canvas>${art(pines, 'pines', 1920, 645)}
    <div class="row last"><button class="btn mari" data-act="example">Try an example</button>${start('night')}</div></section>`;
}

export function mount() {
  const small = innerWidth < 720;
  const scene = (id, o, stitch) => new Surface($(id), { paint: makeScene(() => o), stitch, animated: true, touch: true });
  scene('#w-scene', { time: small ? 'dusk' : timeOfDay(16), snow: 1, wind: 12, lit: true, word: 'Mitten' }, small ? 5 : 10);
  scene('#w-end', { time: 'night', snow: 0.8, wind: 8, lit: true, word: 'Stay warm', center: true, wordWidth: 0.46, wordAt: small ? 0.24 : 0.23, hem: false, empty: true }, small ? 5 : 9);

  // the big mitten: runs through the three days until someone picks one
  let day = 0, from = 1, began = 0, now = 0;
  const pressed = () => $$('[data-day]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.day) === day)));
  const mitten = new Surface($('#w-mitten'), { ...BIG, animated: true, paint: paintMitten((frame) => {
    now = frame;
    if (!isStill() && frame - began > LOOP) { from = day; day = (day + 1) % DAYS.length; began = frame; pressed(); }
    return { from, to: day, t: frame - began };
  }) });
  $$('[data-day]').forEach((b) => b.addEventListener('click', () => { from = day; day = Number(b.dataset.day); began = now; pressed(); mitten.redraw(); }));

  for (const [id, paint] of EFFECTS) new Surface($(`#s-${id}`), { ...SWATCH, paint, animated: true });
  const T = { 't-1': ['hearts', '#a81f3a', '#3c2154', '#f6b32e', '#a81f3a'], 't-2': ['zigzag', '#3c2154', '#f6b32e', '#c22b22', '#fbfcff'], 't-4': ['flakes', '#f6b32e', '#8fc1ee', '#2f5fc4', '#fbfcff'], 't-5': ['hearts', '#7c4437', '#12143f', '#a81f3a', '#fbfcff'], 't-3': ['pines', '#8fc1ee', '#0f3f3a', '#1f7a6a', '#fbfcff'] };
  for (const [id, args] of Object.entries(T)) new Surface($(`#${id}`), { paint: paintTrim(...args), stitch: small ? 7 : 10, rows: TRIM_ROWS });
  const ink = { '#': '#fbfcff', o: '#8fc1ee', x: '#f6b32e' };
  const bg = { clock: '#a81f3a', phone: '#1c5a4e', house: '#3c2154' };
  $$('[data-icon]').forEach((c) => new Surface(c, { ...ICON, paint: paintIcon(c.dataset.icon, bg[c.dataset.icon], ink) }));

  /** Where a figure's soles are, counted in the stitches of the scene behind it. */
  const soles = (figure, scene, art) => (cols, rows) => {
    const a = $(figure).getBoundingClientRect(), s = $(scene).getBoundingClientRect();
    return { x: Math.round((a.left + a.width / 2 - s.left) / s.width * cols), y: Math.round((a.top + a.height * art.foot / art.rows - s.top) / s.height * rows) };
  };
  new Surface($('#w-yard'), { paint: paintYard(soles('#w-doll', '#w-yard', DOLL)), stitch: small ? 7 : 10, animated: true });
  $$('[data-gear-icon]').forEach((c) => new Surface(c, { ...GEAR_ICON, paint: paintGear(c.dataset.gearIcon) }));

  // the doll dresses itself once, then it is yours
  const on = new Set(); let mine = false;
  const wear = () => $$('[data-gear]').forEach((b) => b.setAttribute('aria-pressed', String(on.has(b.dataset.gear))));
  const paint = paintDoll(on, false);
  const doll = new Surface($('#w-doll'), { ...DOLL, animated: true, paint: (g) => {
    const n = g.still ? GEAR.length : Math.floor(g.frame / 7);
    if (!mine && on.size < Math.min(n, GEAR.length)) { GEAR.slice(0, n).forEach(([id]) => on.add(id)); wear(); $('.gear-why').textContent = GEAR[Math.min(n, GEAR.length) - 1][3]; }
    paint(g);
  } });
  $$('[data-gear]').forEach((b) => b.addEventListener('click', () => {
    mine = true; $('.gear-why').setAttribute('aria-live', 'polite'); const id = b.dataset.gear;
    if (!on.delete(id)) { on.add(id); $('.gear-why').textContent = GEAR.find(([g]) => g === id)[3]; } else $('.gear-why').textContent = '';
    wear(); doll.redraw();
  }));

  const today = localToday(), last = addDays(today, -2);
  const cold = (ago, sense) => ({ type: 'cold', date: addDays(today, -ago), sense });
  const days = scarfDays(exampleForecast().days, today, { ...blankProfile(), lastTreatment: last, treatments: [addDays(last, -14)] }, [cold(1, 2), cold(13, 1)]).slice(-18);
  const c = $('#w-scarf'), rows = scarfRows(days), whole = paintScarf(days); c.style.aspectRatio = `${SCARF.cols} / ${rows * 0.86}`;
  // notes pinned beside their stripes; the newest day is at the top
  const newest = [...days].reverse(), mid = newest.reduce((best, d, i) => (i > 5 && i < 11 && d.low < newest[best].low ? i : best), 6);
  const notes = [[1, 'Dots: cold hurt that day'], [2, 'Zigzag: treatment day'], [mid, `${newest[mid].yarn.name}: a low of ${deg(newest[mid].low)}`], [16, 'The treatment before']];
  $('.notes').innerHTML = notes.map(([i, text], n) => `<li style="top:${((SCARF.fringe + (i + 0.5) * ROWS_PER_DAY + [-2.5, 2.5, 0, 0][n]) / rows * 100).toFixed(1)}%">${text}</li>`).join('');
  new Surface(c, { cols: SCARF.cols, rows, animated: true, paint: (g) => {
    const left = g.still ? 0 : Math.max(0, Math.round(rows * 0.6) - g.frame * 2);
    if (!left) $('.notes').classList.add('on');
    g.ctx.save(); g.ctx.translate(0, -left); whole(g); g.ctx.restore();
  } });
  new Surface($('#w-nurse'), { cols: NURSE.cols, rows: NURSE.rows, animated: true, paint: paintNurse(newest.map((d) => d.yarn.hex)) });
  new Surface($('#w-room'), { paint: paintRoom(soles('#w-nurse', '#w-room', NURSE)), stitch: small ? 7 : 10, animated: true });
}
