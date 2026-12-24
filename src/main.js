import '@fontsource/caprasimo/latin.css';
import '@fontsource-variable/atkinson-hyperlegible-next';
import './styles/app.css';
import { state, startExample, leaveExample, hasSaved } from './lib/store.js';
import { loadWeather, live } from './context.js';
import { setPaused, isStill } from './knit/renderer.js';
import { forgetLettering } from './knit/draw.js';
import { $, $$, yarn } from './ui.js';
import * as welcome from './views/welcome.js';
import * as setup from './views/setup.js';
import * as today from './views/today.js';
import * as out from './views/out.js';
import * as check from './views/check.js';
import * as home from './views/home.js';
import * as scarf from './views/scarf.js';

const VIEWS = { '': welcome, setup, today, out, check, home, scarf };
const TABS = [['today', 'Today', '#3f6fd6'], ['out', 'Go out', '#f5b22d'], ['check', 'Check', '#d93a2b'], ['home', 'Home', '#1f7a6a'], ['scarf', 'Scarf', '#8a55b8']];
let route = '', paused = false;

const parse = () => location.hash.replace(/^#\/?/, '');
const go = (r) => { if (parse() === r) show(); else location.hash = `#/${r}`; };

function chrome() {
  $('#top').innerHTML = `<a class="logo" href="#/">${'<img src="./icon.svg" alt="" width="36" height="36">'}<span>Mitten</span></a>
    ${state.ready && route !== '' ? `<nav aria-label="Main">${TABS.map(([id, t, c]) => `<a href="#/${id}" ${route === id ? 'aria-current="page"' : ''}>${yarn(c)}<span>${t}</span></a>`).join('')}</nav>` : ''}
    <div class="tools">${matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : `<button class="tool pause" data-act="pause" aria-pressed="${paused}" aria-label="Pause movement"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paused ? 'M8 5l11 7-11 7z' : 'M7 5h4v14H7zM14 5h4v14h-4z'}" fill="currentColor"/></svg><span aria-hidden="true">${paused ? 'Play' : 'Pause'}</span></button>`}${state.ready ? '<a class="tool" href="#/setup" aria-label="My details"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9m5 0h2M4 17h3m5 0h8" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="15.5" cy="7" r="2.5" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="9.5" cy="17" r="2.5" fill="none" stroke="currentColor" stroke-width="2.5"/></svg></a>' : ''}</div>`;
  $('#foot').innerHTML = `<div class="wrap">${state.example && route !== '' ? '<p><b>You are looking at an example</b> with a made-up person and forecast. <button class="link" data-act="leave">Use my own details</button></p>' : ''}
    <p>Mitten gives general information and does not replace your care team. Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a>, places by <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a>, both CC BY 4.0.</p></div>`;
}

/** On the welcome page the label appears once the big name is out of sight, and pause sits with the two moving scenes. */
let watcher;
function watchScenes() {
  watcher?.disconnect();
  document.body.classList.remove('at-top', 'at-scene');
  if (route) return;
  const seen = new Set();
  document.body.classList.add('at-top', 'at-scene');
  watcher = new IntersectionObserver((entries) => {
    for (const e of entries) seen[e.isIntersecting ? 'add' : 'delete'](e.target);
    document.body.classList.toggle('at-top', seen.has($('.banner')));
    document.body.classList.toggle('at-scene', seen.size > 0);
  }, { rootMargin: '-90px 0px -25% 0px' });
  $$('.banner, .finale').forEach((s) => watcher.observe(s));
}

function draw(focus) {
  const v = VIEWS[route], y = scrollY;
  $('#main').innerHTML = v.render(); chrome();
  document.title = route ? `${v.title} · Mitten` : 'Mitten: a winter companion during cancer treatment';
  document.body.dataset.route = route || 'welcome'; watchScenes();
  v.mount($('#main'), go, (f) => { draw(f ?? null); });
  if (focus === undefined) { scrollTo(0, 0); }
  else {
    scrollTo(0, y);
    const el = focus && $(focus);
    if (el) { if (el.tagName === 'H1') el.tabIndex = -1; el.focus({ preventScroll: el.tagName !== 'H1' }); }
  }
}

async function show() {
  const want = parse(), prev = route;
  if (!(want in VIEWS)) { if (want) return; }   // in-page anchors such as #main
  route = want;
  if (route && route !== 'setup' && !state.ready) { location.replace('#/'); return; }
  if (prev !== route) { today.resetPreview(); if (route === 'check') check.resetCheck(); }
  if (state.ready && route && !['setup', 'check', 'home'].includes(route) && !(live.forecast && Date.now() - live.at < 1800000 && live.key)) {
    if (!live.forecast) { $('#main').innerHTML = '<section class="band sky top full"><div class="wrap"><p class="lead" role="status">Reading the forecast…</p></div></section>'; chrome(); }
    await loadWeather();
    if (route !== want) return;
  } else if (state.ready && !live.forecast) loadWeather();
  draw();
  if (prev !== want) { const h = $('h1'); if (h && prev) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}

document.addEventListener('click', async (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'example') { startExample(); live.forecast = null; await loadWeather(); go('today'); }
  if (act === 'mine' && state.example) { leaveExample(); live.forecast = null; live.key = ''; }
  if (act === 'leave') { leaveExample(); live.forecast = null; live.key = ''; go(hasSaved() ? 'today' : 'setup'); }
  if (act === 'retry') { await loadWeather(true); draw(); }
  if (act === 'pause') { paused = !paused; setPaused(paused); document.body.classList.toggle('paused', paused); chrome(); $('[data-act=pause]')?.focus(); }
  const a = e.target.closest('a[href^="#"]');
  if (a && !a.getAttribute('href').startsWith('#/')) { e.preventDefault(); const t = $(a.getAttribute('href')); t?.scrollIntoView({ behavior: isStill() ? 'auto' : 'smooth' }); if (t?.id === 'main') t.focus(); }
});
addEventListener('hashchange', show);
document.addEventListener('visibilitychange', () => { if (!document.hidden && state.ready && ['today', 'out'].includes(route) && Date.now() - live.at > 1800000) loadWeather().then(() => draw(null)); });

Promise.race([Promise.all([document.fonts.load('40px Caprasimo'), document.fonts.load("800 40px 'Atkinson Hyperlegible Next Variable'", '0123456789−°')]), new Promise((r) => setTimeout(r, 1500))]).then(() => { forgetLettering(); show(); });
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js');
