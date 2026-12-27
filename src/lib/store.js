import { addDays, localToday } from './cycle.js';
import { FORECAST_DAYS, parseForecast } from './weather.js';
import { mergeDay } from './diary.js';
import { RESULTS } from './check.js';

const KEY = 'mitten.v1', WX = 'mitten.weather.v1';
export const blankProfile = () => ({ flags: {}, lastTreatment: '', treatments: [], cycle: 14, coldDays: 5, lineIn: 10, lineOut: 0, feverC: 37.5, phone: '', place: null, unit: 'C' });
const blank = () => ({ ready: false, example: false, profile: blankProfile(), log: [], house: {}, kit: {}, events: [], questions: [], card: {}, trip: null, recheck: 0 });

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

export const stamp = (entry) => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: new Date().toISOString(), ...entry });
export function addLog(entry) { state.log.push(stamp(entry)); save(); }
export function checkIn(date, answers) { state.log = mergeDay(state.log, date, answers, stamp); save(); }

/** Everything, as a file the person keeps, because nothing is stored anywhere else. */
export const backup = () => JSON.stringify({ app: 'mitten', v: 1, saved: new Date().toISOString(), state: { ...state, example: false, trip: null } });
/** Reads such a file back. Returns false and changes nothing if it is not one. */
export function restore(text) {
  try {
    const o = JSON.parse(text), s = o?.state, list = (x) => (Array.isArray(x) ? x : []), map = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
    const place = s?.profile?.place;
    if (o.app !== 'mitten' || !s.ready || typeof place?.lat !== 'number' || typeof place?.lon !== 'number') return false;
    const day = /^\d{4}-\d\d-\d\d$/, num = (v, lo, hi, d) => (Number.isFinite(v) && v >= lo && v <= hi ? v : d), base = blankProfile();
    const p = { ...base, ...s.profile, flags: map(s.profile.flags), treatments: list(s.profile.treatments).filter((d) => day.test(d)) };
    p.lastTreatment = day.test(p.lastTreatment) ? p.lastTreatment : ''; p.phone = String(p.phone ?? '').slice(0, 40); p.unit = p.unit === 'F' ? 'F' : 'C';
    p.cycle = num(p.cycle, 7, 56, base.cycle); p.coldDays = num(p.coldDays, 0, 20, base.coldDays); p.lineIn = num(p.lineIn, -40, 30, base.lineIn); p.lineOut = num(p.lineOut, -40, 30, base.lineOut); p.feverC = num(p.feverC, 37, 38, base.feverC);
    const scale = (v) => v == null || (Number.isInteger(v) && v >= 0 && v <= 3);
    const log = list(s.log).filter((e) => e && day.test(e.date) && ((e.type === 'cold' && Number.isInteger(e.sense) && scale(e.sense)) || (e.type === 'check' && e.result in RESULTS && Array.isArray(e.signs)) || (e.type === 'day' && scale(e.energy) && scale(e.tingle)))).map((e) => ({ ...e, id: String(e.id), at: String(e.at ?? ''), where: e.where === 'indoors' ? 'indoors' : 'outside', tempC: Number.isFinite(e.tempC) ? e.tempC : null, feels: Number.isFinite(e.feels) ? e.feels : null }));
    state = { ...blank(), ready: true, profile: p, log, house: map(s.house), kit: map(s.kit), events: list(s.events).filter((e) => e && day.test(e.date) && (!e.time || /^\d\d:\d\d$/.test(e.time))).map((e) => ({ ...e, id: String(e.id), text: String(e.text ?? '').slice(0, 80) })), questions: list(s.questions).filter((q) => typeof q === 'string').map((q) => q.slice(0, 300)) };
    for (const k of ['name', 'contact', 'allergy']) if (typeof s.card?.[k] === 'string') state.card[k] = s.card[k].slice(0, 120);
    save(); return true;
  } catch { return false; }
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
    house: { tap: true, bed: true }, kit: { meds: true, phone: true, thermo: true, number: true },
    events: [{ id: 'e1', kind: 'scan', date: addDays(today, 4), time: '10:00', text: 'Blood test' }, { id: 'e2', kind: 'visit', date: addDays(today, 11), time: '14:30', text: 'Clinic, Dr Hale' }],
    questions: ['Can I have the flu vaccine between two treatments?'],
    log: [
      { id: 'a', type: 'cold', date: addDays(today, -15), feels: 6, where: 'outside', sense: 2 },
      { id: 'b', type: 'cold', date: addDays(today, -13), feels: 3, where: 'outside', sense: 1 },
      { id: 'c', type: 'cold', date: addDays(today, -8), feels: 1, where: 'outside', sense: 0 },
      { id: 'd', type: 'cold', date: addDays(today, -1), feels: 9, where: 'outside', sense: 2 },
      ...[[-16, 1, 1], [-15, 1, 2], [-14, 0, 2], [-13, 1, 2, 36.7], [-12, 1, 1], [-10, 2, 1], [-9, 2, 0, 36.6], [-7, 3, 0], [-5, 3, 0], [-3, 3, 0, 36.5], [-2, 2, 1, 36.8], [-1, 1, 2, 36.9]].map(([d, energy, tingle, tempC], i) => ({ id: `n${i}`, type: 'day', date: addDays(today, d), energy, tingle, tempC: tempC ?? null })),
      { id: 'k', type: 'check', date: addDays(today, -12), result: 'warm', tempC: 36.7, signs: ['shiver'] },
    ].map((e) => ({ ...e, at: `${e.date}T12:00:00.000Z` })),
  };
}

export function exampleForecast(now = new Date()) {
  const today = localToday(now);
  const time = [], t = [], a = [], w = [], p = [], s = [], c = [], u = [], day = [];
  for (let i = 0; i < FORECAST_DAYS * 24; i++) {
    const h = i % 24, d = Math.floor(i / 24), warm = Math.sin(((h - 8) / 24) * 2 * Math.PI);
    const temp = [-4, 1, 5, 2, 3, 6, 4, -1, -3, 0, 4, 7, 5, 2][d] + warm * 3.5, wind = [22, 12, 9, 14, 11, 8, 16, 20, 18, 10, 9, 12, 15, 11][d] + 5 * Math.sin(i / 3);
    const snowing = (d === 0 && (h >= 15 || h < 6)) || ((d === 7 || d === 8) && h > 6), raining = (d === 4 || d === 12) && h > 9 && h < 17;
    time.push(`${addDays(today, d)}T${String(h).padStart(2, '0')}:00`);
    t.push(+temp.toFixed(1)); a.push(+(temp - 1.5 - wind * 0.13).toFixed(1)); w.push(+wind.toFixed(1));
    p.push(snowing ? 0.4 : raining ? 0.8 : 0); s.push(snowing ? 0.3 : 0); c.push(snowing ? 73 : raining ? 61 : d === 1 ? 2 : d % 3 === 0 && d ? 3 : 1);
    u.push(h > 9 && h < 15 ? 1 : 0); day.push(h >= 8 && h < 16 ? 1 : 0);
  }
  const dates = [], lows = [];
  for (let i = -42; i < FORECAST_DAYS; i++) {
    dates.push(addDays(today, i));
    lows.push(i < 0 ? +(4 - (42 + i) * 0.27 + 6 * Math.sin(i / 3.1) + 3 * Math.sin(i * 1.7)).toFixed(1) : Math.min(...a.slice(i * 24, i * 24 + 24)));
  }
  return parseForecast({
    utc_offset_seconds: -now.getTimezoneOffset() * 60,
    hourly: { time, temperature_2m: t, apparent_temperature: a, wind_speed_10m: w, precipitation: p, snowfall: s, weather_code: c, uv_index: u, is_day: day },
    daily: { time: dates, apparent_temperature_min: lows },
  });
}
