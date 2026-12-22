import { state, save } from '../lib/store.js';
import { HOUSE, paintHouse } from '../knit/house.js';
import { Surface } from '../knit/renderer.js';
import { $, $$, esc, src } from '../ui.js';

export const title = 'Home';
// x and y are stitches on the knitted house.
const TRAPS = [
  { id: 'door', x: 84, y: 62, name: 'Front door', trap: 'Keys, handles and the steering wheel are cold metal.', swap: 'Hang mittens on a hook by the door and put them on before you touch anything.', source: 'medline' },
  { id: 'fridge', x: 19, y: 60, name: 'Fridge and freezer', trap: 'Reaching in can set off tingling or pain.', swap: 'Keep a pair of gloves on the fridge door, or ask someone else to reach in.', source: 'macOx' },
  { id: 'drink', x: 31, y: 63, name: 'Drinks', trap: 'Cold water and ice can tighten your throat on sensitive days.', swap: 'Keep a jug at room temperature, and a flask of something warm.', source: 'medline' },
  { id: 'tap', x: 64, y: 41, name: 'Bathroom tap', trap: 'Cold water on your hands can hurt.', swap: 'Run it until it is warm. Test it with your elbow if your hands are numb.', source: 'macNerve' },
  { id: 'shower', x: 82, y: 41, name: 'Shower', trap: 'Very hot water dries sore skin, and can burn skin that feels less.', swap: 'Lukewarm and short. Pat dry and moisturise.', source: 'macSkin' },
  { id: 'bed', x: 23, y: 44, name: 'Bed', trap: 'Without hair, your head can feel cold even indoors.', swap: 'A soft cotton cap and warm socks. Take your temperature if you wake up shivering.', source: 'macHair' },
  { id: 'window', x: 37, y: 36, name: 'Draughts and air conditioning', trap: 'Moving cold air is a trigger indoors too.', swap: 'Draw thick curtains, and sit away from vents and windows.', source: 'medline' },
  { id: 'heat', x: 62, y: 67, name: 'Heat pads and radiators', trap: 'Numb skin does not notice a burn.', swap: 'Warm up with layers. Keep heat pads off numb skin, and sit back from the radiator.', source: 'nciNerve' },
  { id: 'floor', x: 47, y: 72, name: 'Floors and rugs', trap: 'Bare feet get cold, and loose rugs slide.', swap: 'Wear shoes with soft, firm soles indoors, and take up loose rugs.', source: 'nciNerve' },
];
let open = 'fridge';
const done = () => new Set(TRAPS.filter((t) => state.house[t.id]).map((t) => t.id));

const card = () => {
  const t = TRAPS.find((x) => x.id === open), ok = state.house[t.id];
  return `<h2>${t.name}</h2><p>${esc(t.trap)}</p><h3>Swap</h3><p>${esc(t.swap)}${src(t.source)}</p><button class="btn ${ok ? 'line' : 'red'}" id="sort" aria-pressed="${Boolean(ok)}">${ok ? 'Sorted. Undo' : 'This is sorted'}</button>`;
};
const score = () => { const k = done().size; return k === TRAPS.length ? 'Every trap is sorted. The house is warm.' : `${k} of ${TRAPS.length} sorted`; };

export function render() {
  return `<section class="band pine top full"><div class="wrap">
    <div class="split"><h1>A house without cold traps</h1><p class="lead" id="score" role="status">${score()}</p></div>
    <div class="duo house-duo"><div class="house"><canvas id="house" role="img" aria-label="A knitted house cut open. Rooms turn from cold blue to warm orange as you sort them."></canvas>
      ${TRAPS.map((t) => `<button class="spot" data-spot="${t.id}" style="left:${(t.x / HOUSE.cols) * 100}%;top:${(t.y / HOUSE.rows) * 100}%" aria-label="${t.name}${state.house[t.id] ? ', sorted' : ''}" aria-pressed="${t.id === open}"></button>`).join('')}</div>
      <div class="tag" id="card" aria-live="polite">${card()}</div></div>
  </div></section>`;
}

export function mount() {
  const c = $('#house'); c.style.aspectRatio = `${HOUSE.cols} / ${HOUSE.rows * 0.86}`;
  const s = new Surface(c, { paint: (g) => paintHouse(done())(g), ...HOUSE, animated: true });
  const show = () => {
    $('#card').innerHTML = card(); $('#score').textContent = score();
    $$('[data-spot]').forEach((b) => { const t = TRAPS.find((x) => x.id === b.dataset.spot), ok = state.house[t.id]; b.setAttribute('aria-pressed', t.id === open); b.setAttribute('aria-label', t.name + (ok ? ', sorted' : '')); b.classList.toggle('done', Boolean(ok)); });
    $('#sort').onclick = () => { state.house[open] = !state.house[open]; save(); s.redraw(); show(); $('#sort').focus(); };
  };
  $$('[data-spot]').forEach((b) => b.addEventListener('click', () => { open = b.dataset.spot; show(); }));
  show();
}
