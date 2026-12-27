import { state } from './lib/store.js';
import { SOURCES } from './lib/sources.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const toUnit = (c) => (state.profile.unit === 'F' ? c * 9 / 5 + 32 : c);
export const fromUnit = (v) => (state.profile.unit === 'F' ? (v - 32) * 5 / 9 : v);
const minus = (s) => String(s).replace('-', '−');
/** Weather temperature, whole degrees. */
export const deg = (c) => { const v = Math.round(toUnit(c)); return `${minus(v === 0 ? 0 : v)}°`; };
/** Body temperature, one decimal and the unit. */
export const bodyTemp = (c) => `${toUnit(c).toFixed(1)}°${state.profile.unit}`;

export const src = (id) => (SOURCES[id] ? ` <a class="src" href="${SOURCES[id].url}" target="_blank" rel="noopener">${esc(SOURCES[id].name)}</a>` : '');
export const clock = (time) => time.slice(11, 16);
export const dayName = (iso, today) => {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  if (iso.slice(0, 10) === today) return 'Today';
  return d.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
};
export const shortDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

let timer;
export function toast(text) {
  const t = $('#toast'); t.textContent = text; t.classList.add('on');
  clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 3200);
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied'); }
  catch { toast('Copying is blocked here. Select the text instead.'); }
}
export async function share(text) {
  if (!navigator.share) return copy(text);
  try { await navigator.share({ text }); } catch (e) { if (e.name !== 'AbortError') copy(text); }
}
export const yarn = (c) => `<svg class="yarn" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="${c}"/><path d="M4 8c5-1 11 2 14 8M3 13c4-1 8 1 11 7M8 3c6 1 11 5 13 11M13 2c4 2 7 4 8.5 8" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/></svg>`;
/** Offers a small text file to save. */
export function download(name, text, type = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/** Paints every `data-trim="kind,above,below,main"` border on the page. */
export const trims = (Surface, paintTrim, rows) => $$('[data-trim]').forEach((c) => new Surface(c, { paint: paintTrim(...c.dataset.trim.split(',')), stitch: innerWidth < 720 ? 7 : 10, rows }));
/** Where a figure's soles are, counted in the stitches of the scene behind it. */
export const soles = (figure, scene, art) => (cols, rows) => {
  const a = $(figure).getBoundingClientRect(), s = $(scene).getBoundingClientRect();
  return { x: Math.round(((a.left + a.width / 2 - s.left) / s.width) * cols), y: Math.round(((a.top + (a.height * art.foot) / art.rows - s.top) / s.height) * rows) };
};
