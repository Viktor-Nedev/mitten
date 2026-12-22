// Everything a screen needs to know about "now", worked out in one place.
import { state, cacheWeather, cachedWeather, exampleForecast } from './lib/store.js';
import { fetchForecast, nowIndex, placeHour } from './lib/weather.js';
import { cycleInfo, localToday } from './lib/cycle.js';
import { personalLines } from './lib/learn.js';

export const live = { forecast: null, error: null, at: 0, key: '' };

export async function loadWeather(force = false) {
  const p = state.profile.place;
  if (!p) return;
  if (state.example) { Object.assign(live, { forecast: exampleForecast(), error: null, at: Date.now(), key: 'example' }); return; }
  const key = `${p.lat},${p.lon}`;
  if (!force && live.key === key && live.forecast && Date.now() - live.at < 30 * 60000) return;
  if (live.key !== key) live.forecast = null;
  try {
    const forecast = await fetchForecast(p);
    Object.assign(live, { forecast, error: null, at: Date.now(), key }); cacheWeather(p, forecast);
  } catch (e) {
    const old = cachedWeather(p);
    const usable = old && old.forecast.hours.at(-1).time > placeHour(old.forecast);
    Object.assign(live, { forecast: usable ? old.forecast : null, error: usable ? 'stale' : 'none', at: usable ? old.at : 0, key: '' });
  }
}

export function now() {
  const { profile, log } = state, f = live.forecast;
  const today = f ? placeHour(f).slice(0, 10) : localToday();
  const index = f ? nowIndex(f) : 0;
  return { profile, f, today, index, hour: f?.hours[index], cycle: cycleInfo(profile, today), lines: personalLines(profile, log) };
}
