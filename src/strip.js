// The little label that stays on screen while someone is outside or waiting to measure again.
import { state, save } from './lib/store.js';
import { tripIsOld, tripState } from './lib/trip.js';
import { $ } from './ui.js';

export const clockAt = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
let last = '', beat = null;
const listeners = new Set();
/** Calls `fn` every few seconds while its element is on the page. */
export function onTick(el, fn) { listeners.add({ el, fn }); }

export function drawStrip(route) {
  const box = $('#strip'); if (!box) return;
  if (state.trip && tripIsOld(state.trip)) { state.trip = null; save(); }
  let text = '', href = '', phase = '';
  if (state.trip) {
    const t = tripState(state.trip); phase = `trip-${t.phase}`; href = '#/out';
    text = { out: `Turn back at ${clockAt(t.turnAt)}`, back: `Turn back now. Home by ${clockAt(t.homeAt)}`, over: 'Are you home? Tell Mitten how it was' }[t.phase];
  } else if (state.recheck) {
    const due = Date.now() >= state.recheck; phase = due ? 'due' : 'wait'; href = '#/check';
    text = due ? 'Time to take your temperature again' : `Measure again at ${clockAt(state.recheck)}`;
  }
  const hide = !text || !state.ready || !route || route === 'help' || (route === 'out' && state.trip) || (route === 'check' && !state.trip);
  box.innerHTML = hide ? '' : `<a class="strip ${phase}" href="${href}">${text}</a>`;
  if (phase !== last) { if (last && ['trip-back', 'trip-over', 'due'].includes(phase)) navigator.vibrate?.([200, 120, 200]); last = phase; }
  for (const l of listeners) { if (l.el.isConnected) l.fn(); else listeners.delete(l); }
}
export function startStrip(getRoute) {
  clearInterval(beat); beat = setInterval(() => drawStrip(getRoute()), 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) drawStrip(getRoute()); });
}
