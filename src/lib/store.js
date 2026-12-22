import { addDays, localToday } from './cycle.js';
import { parseForecast } from './weather.js';

const KEY = 'mitten.v1', WX = 'mitten.weather.v1';
export const blankProfile = () => ({ flags: {}, lastTreatment: '', treatments: [], cycle: 14, coldDays: 5, lineIn: 10, lineOut: 0, feverC: 37.5, phone: '', place: null, unit: 'C' });
const blank = () => ({ ready: false, example: false, profile: blankProfile(), log: [], house: {} });

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const saved = read(KEY);
export let state = saved?.profile ? { ...blank(), ...saved, profile: { ...blankProfile(), ...saved.profile } } : blank();

export let saveFailed = false;
/** The example is never written to storage, so it cannot overwrite someone's real diary. */
export function save() {
  if (state.example) return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
}
export const hasSaved = () => Boolean(read(KEY)?.ready);
export function leaveExample() { const s = read(KEY); state = s?.profile ? { ...blank(), ...s, profile: { ...blankProfile(), ...s.profile } } : blank(); }
export function erase() { localStorage.removeItem(KEY); localStorage.removeItem(WX); state = blank(); }

export function addLog(entry) {
  state.log.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: new Date().toISOString(), ...entry });
  save();
}
export function removeLog(id) { state.log = state.log.filter((e) => e.id !== id); save(); }

const placeKey = (p) => `${p.lat.toFixed(2)},${p.lon.toFixed(2)}`;
export const cacheWeather = (place, forecast) => { try { localStorage.setItem(WX, JSON.stringify({ key: placeKey(place), at: Date.now(), forecast })); } catch { /* the app works without a cache */ } };
export const cachedWeather = (place) => { const c = read(WX); return c && c.key === placeKey(place) ? c : null; };

/** A made-up person and a made-up cold spell, so anyone can try the app straight away. */
export function startExample(today = localToday()) {
  const last = addDays(today, -2);
  state = {
    ...blank(), ready: true, example: true,
    profile: { ...blankProfile(), flags: { cold: true, numb: true, infection: true, hair: true }, lastTreatment: last, treatments: [addDays(last, -28), addDays(last, -14), last], place: { name: 'Example town', lat: 0, lon: 0, cc: 'GB' }, phone: '555 0142' },
    house: { tap: true },
    log: [
      { id: 'a', type: 'cold', date: addDays(today, -15), feels: 6, where: 'outside', sense: 2 },
      { id: 'b', type: 'cold', date: addDays(today, -13), feels: 3, where: 'outside', sense: 1 },
      { id: 'c', type: 'cold', date: addDays(today, -8), feels: 1, where: 'outside', sense: 0 },
      { id: 'd', type: 'cold', date: addDays(today, -1), feels: 9, where: 'outside', sense: 2 },
    ].map((e) => ({ ...e, at: `${e.date}T12:00:00.000Z` })),
  };
}

export function exampleForecast(now = new Date()) {
  const today = localToday(now);
  const time = [], t = [], a = [], w = [], p = [], s = [], c = [], u = [], day = [];
  for (let i = 0; i < 72; i++) {
    const h = i % 24, d = Math.floor(i / 24), warm = Math.sin(((h - 8) / 24) * 2 * Math.PI);
    const temp = [-4, 1, 5][d] + warm * 3.5, wind = [22, 12, 9][d] + 5 * Math.sin(i / 3);
    const snowing = d === 0 && (h >= 15 || h < 6);
    time.push(`${addDays(today, d)}T${String(h).padStart(2, '0')}:00`);
    t.push(+temp.toFixed(1)); a.push(+(temp - 1.5 - wind * 0.13).toFixed(1)); w.push(+wind.toFixed(1));
    p.push(snowing ? 0.4 : 0); s.push(snowing ? 0.3 : 0); c.push(snowing ? 73 : d === 1 ? 2 : 1);
    u.push(h > 9 && h < 15 ? 1 : 0); day.push(h >= 8 && h < 16 ? 1 : 0);
  }
  const dates = [], lows = [];
  for (let i = -42; i < 3; i++) {
    dates.push(addDays(today, i));
    lows.push(i < 0 ? +(4 - (42 + i) * 0.27 + 6 * Math.sin(i / 3.1) + 3 * Math.sin(i * 1.7)).toFixed(1) : Math.min(...a.slice(i * 24, i * 24 + 24)));
  }
  return parseForecast({
    utc_offset_seconds: -now.getTimezoneOffset() * 60,
    hourly: { time, temperature_2m: t, apparent_temperature: a, wind_speed_10m: w, precipitation: p, snowfall: s, weather_code: c, uv_index: u, is_day: day },
    daily: { time: dates, apparent_temperature_min: lows },
  });
}
