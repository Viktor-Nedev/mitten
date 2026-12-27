import { state, save } from '../lib/store.js';
import { HOUSE, paintHouse } from '../knit/house.js';
import { paintGarden, paintShelf, shelves } from '../knit/things.js';
import { paintTrim, TRIM_ROWS } from '../knit/trim.js';
import { Surface } from '../knit/renderer.js';
import { SHELF } from '../lib/kit.js';
import thermometer from '../art/thermometer.webp';
import { $, $$, copy, esc, share, soles, src, trims } from '../ui.js';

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

const ROOMS = [['Kitchen', ['fridge', 'drink']], ['Bathroom', ['tap', 'shower']], ['Bedroom', ['bed', 'window']], ['Living room', ['heat', 'floor']], ['Hall', ['door']]];
const trap = (id) => TRAPS.find((t) => t.id === id);
const stocked = () => { const k = SHELF.filter((s) => state.kit[s.id]).length; return k === SHELF.length ? 'The shelf is full. Let it snow.' : `${k} of ${SHELF.length} on the shelf`; };
/** Plain words for whoever shares the house: only what is still open. */
function listText() {
  const open = TRAPS.filter((t) => !state.house[t.id]), missing = SHELF.filter((s) => !state.kit[s.id]);
  if (!open.length && !missing.length) return 'Our home is ready for winter. Thank you for your help!';
  return ['Could you help me get our home ready for winter? Cold is hard on me during treatment.', ...(open.length ? ['', 'At home:', ...open.map((t) => `- ${t.name}: ${t.swap}`)] : []), ...(missing.length ? ['', 'To get:', ...missing.map((s) => `- ${s.name.replace('my phone', 'your phone')}`)] : []), '', 'Thank you!'].join('\n');
}

export function render() {
  return `<section class="band pine top home-scene"><canvas id="garden" class="scene" aria-hidden="true"></canvas><div class="wrap">
    <div class="split"><h1>A house without cold traps</h1><p class="lead" id="score" role="status">${score()}</p></div>
    <div class="duo house-duo"><div class="house"><canvas id="house" role="img" aria-label="A knitted house cut open. Rooms turn from cold blue to warm orange as you sort them."></canvas>
      ${TRAPS.map((t) => `<button class="spot" data-spot="${t.id}" style="left:${(t.x / HOUSE.cols) * 100}%;top:${(t.y / HOUSE.rows) * 100}%" aria-label="${t.name}${state.house[t.id] ? ', sorted' : ''}" aria-pressed="${t.id === open}"></button>`).join('')}</div>
      <div class="tag felt" id="card" aria-live="polite">${card()}</div></div>
  </div></section>
  <canvas class="trim" data-trim="zigzag,#eaf5f3,#f6b32e,#c22b22" aria-hidden="true"></canvas>
  <section class="band marigold"><div class="wrap"><div class="split"><h2>Room by room</h2><div class="row"><button class="btn red" id="send">Send the list to someone at home</button><button class="btn line" id="copy">Copy it</button></div></div>
    <div class="rooms">${ROOMS.map(([name, ids]) => `<fieldset class="tag felt"><legend>${name}</legend>${ids.map((id) => { const t = trap(id); return `<label class="tick"><input type="checkbox" data-trap="${id}" ${state.house[id] ? 'checked' : ''}><span><b>${t.name}</b><small>${esc(t.swap)}</small></span></label>`; }).join('')}</fieldset>`).join('')}</div></div></section>
  <canvas class="trim" data-trim="flakes,#f6b32e,#a81f3a,#2f5fc4" aria-hidden="true"></canvas>
  <section class="band red"><div class="wrap"><div class="split"><h2>The winter shelf</h2><p class="lead" id="stock" role="status">${stocked()}</p></div>
    <div class="shelf"><canvas id="shelf" role="img" aria-label="A knitted shelf. Each thing you have at home appears on it."></canvas>
      <div class="tag felt pack"><img class="photo" src="${thermometer}" width="800" height="650" alt="" loading="lazy" decoding="async"><div><p>Tick what you already have. The rest goes on the list above.</p><div class="stock">${SHELF.map((s) => `<div><label class="tick"><input type="checkbox" data-kit="${s.id}" ${state.kit[s.id] ? 'checked' : ''}><span><b>${s.name}</b><small>${s.why}</small></span></label>${s.source ? `<span class="under">${src(s.source)}</span>` : ''}</div>`).join('')}</div></div></div></div></div></section>`;
}

export function mount() {
  const c = $('#house'); c.style.aspectRatio = `${HOUSE.cols} / ${HOUSE.rows * 0.86}`;
  const s = new Surface(c, { paint: (g) => paintHouse(done())(g), ...HOUSE, animated: true });
  new Surface($('#garden'), { paint: paintGarden(soles('#house', '#garden', { foot: 77, rows: HOUSE.rows })), stitch: innerWidth < 720 ? 6 : 9, animated: true });
  const shelf = $('#shelf'), each = innerWidth < 720 ? 4 : 8, size = shelves(each); shelf.style.aspectRatio = `${size.cols} / ${size.rows * 0.86}`;
  const board = new Surface(shelf, { ...size, animated: true, paint: paintShelf(SHELF, (id) => state.kit[id], each) });
  trims(Surface, paintTrim, TRIM_ROWS);
  const show = () => {
    $('#card').innerHTML = card(); $('#score').textContent = score();
    $$('[data-spot]').forEach((b) => { const t = trap(b.dataset.spot), ok = state.house[t.id]; b.setAttribute('aria-pressed', t.id === open); b.setAttribute('aria-label', t.name + (ok ? ', sorted' : '')); b.classList.toggle('done', Boolean(ok)); });
    $$('[data-trap]').forEach((b) => { b.checked = Boolean(state.house[b.dataset.trap]); });
    $('#sort').onclick = () => { state.house[open] = !state.house[open]; save(); s.redraw(); show(); $('#sort').focus(); };
  };
  $$('[data-spot]').forEach((b) => b.addEventListener('click', () => { open = b.dataset.spot; show(); }));
  $$('[data-trap]').forEach((b) => b.addEventListener('change', () => { open = b.dataset.trap; state.house[open] = b.checked; save(); s.redraw(); show(); }));
  $$('[data-kit]').forEach((b) => b.addEventListener('change', () => { state.kit[b.dataset.kit] = b.checked; save(); board.redraw(); $('#stock').textContent = stocked(); }));
  $('#send').onclick = () => share(listText()); $('#copy').onclick = () => copy(listText());
  show();
}
