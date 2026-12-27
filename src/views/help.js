import { decodeHelp } from '../lib/helplink.js';
import { TASKS, TELL } from '../lib/kit.js';
import { daysBetween, localToday } from '../lib/cycle.js';
import { makeScene, timeOfDay } from '../knit/scene.js';
import { paintThing, THING } from '../knit/things.js';
import { paintTrim, TRIM_ROWS } from '../knit/trim.js';
import { Surface } from '../knit/renderer.js';
import parcel from '../art/parcel.webp';
import { $, $$, esc, shortDate, share, src, trims } from '../ui.js';

export const title = 'How to help';
/** Only what is in the link; nothing here reads or changes this device's own diary. */
const page = () => decodeHelp(location.hash.replace(/^#\/help\/?/, ''));

export function render() {
  const p = page();
  if (!p) return `<section class="band sky top full"><div class="wrap narrow"><div class="tag felt"><h1>This link is not complete</h1><p>Ask for it again, or copy the whole link into the address bar.</p><a class="btn red" href="#/">What is Mitten?</a></div></div></section>`;
  const who = p.name || 'someone in treatment', age = daysBetween(p.date, localToday());
  return `<section class="hero help-hero"><canvas class="scene" id="scene" aria-hidden="true"></canvas>
    <div class="tag felt hero-tag"><p class="where">Written on ${shortDate(p.date)}</p><h1>How to help ${esc(who)}</h1>
      <p>Winter is harder during cancer treatment. You asked what you could do. Pick one thing, and say when you will do it.</p>
      ${p.note ? `<blockquote>${esc(p.note)}</blockquote>` : ''}${age > 7 ? '<p><b>This list is more than a week old.</b> Ask if it still fits.</p>' : ''}</div></section>
  <section class="band marigold"><div class="wrap"><div class="lead-in"><div><h2>What would help</h2><p class="lead">Small things count. Bring it to the door, stay ten minutes, or just do it and send a message.</p></div><img class="photo" src="${parcel}" width="800" height="668" alt="" loading="lazy" decoding="async"></div><ul class="ways">${TASKS.filter((t) => p.tasks.includes(t.id)).map((t) => `<li class="tag felt"><i class="tile"><canvas data-thing="${t.icon}"></canvas></i><div><h3>${t.label.replace(/ me /, ' them ').replace(' with me', ' with them')}</h3><p>${t.how.replace(' my ', ' their ')}${src(t.source)}</p><button class="btn red" data-do="${t.id}">I can do this</button></div></li>`).join('')}</ul></div></section>
  <canvas class="trim" data-trim="zigzag,#f6b32e,#0f3f3a,#f6b32e" aria-hidden="true"></canvas>
  <section class="band pine"><div class="wrap duo even know">
    <div>${p.tell.length ? `<h2>Good to know</h2><ul class="why">${TELL.filter((t) => p.tell.includes(t.id)).map((t) => `<li>${t.text}${src(t.source)}</li>`).join('')}</ul>` : '<h2>Good to know</h2><p>Ask before you come, and do not mind a last-minute “not today”.</p>'}</div>
    <div class="tag felt red-felt"><h2>If they shiver or feel hot</h2><p>Do not put it down to the weather. Ask them to take their temperature. During chemo, 38°C (100.4°F) or higher means calling their care team at once, day or night.${src('cdcFever')}</p><p>Hard to breathe, chest pain, or confused? Call emergency services.</p></div>
  </div></section>`;
}

export function mount() {
  const p = page(); if (!p) return;
  new Surface($('#scene'), { paint: makeScene(() => ({ time: timeOfDay(new Date().getHours()), snow: 0.8, wind: 8, lit: true })), stitch: innerWidth < 720 ? 6 : 10, animated: true, touch: true });
  $$('[data-thing]').forEach((c) => new Surface(c, { ...THING, paint: paintThing(c.dataset.thing) }));
  trims(Surface, paintTrim, TRIM_ROWS);
  const say = { shop: 'I can do some shopping for you. What do you need, and when suits you?', cook: 'I would like to bring you a warm meal. Which day is good, and is there anything you cannot eat?', lift: 'I can drive you. Tell me the day and time, and I will be at your door.', walk: 'I would like to come out with you. When are you going?', snow: 'I will clear your steps and path. Is tomorrow morning fine?', visit: 'I would like to visit. Tell me a good time, and I will keep it short.' };
  $$('[data-do]').forEach((b) => b.addEventListener('click', () => share(`Hi${p.name ? ` ${p.name}` : ''}! ${say[b.dataset.do]}`)));
}
