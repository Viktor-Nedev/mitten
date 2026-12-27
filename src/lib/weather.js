const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const GEOCODE = 'https://geocoding-api.open-meteo.com/v1/search';
export const PAST_DAYS = 42;
export const FORECAST_DAYS = 14;

/** US National Weather Service wind chill. Input and output in °C and km/h. */
export function windChill(tC, kmh) {
  const t = tC * 9 / 5 + 32, v = kmh / 1.609344;
  if (t > 50 || v <= 3) return tC;
  const w = v ** 0.16;
  return (35.74 + 0.6215 * t - 35.75 * w + 0.4275 * t * w - 32) * 5 / 9;
}

const ICE = new Set([56, 57, 66, 67]);
const SNOW = new Set([71, 73, 75, 77, 85, 86]);
const STORM = new Set([95, 96, 99]);

export function describe(code) {
  if (code === 0) return 'clear';
  if (code <= 2) return 'some cloud';
  if (code === 3) return 'overcast';
  if (code <= 48) return 'fog';
  if (ICE.has(code)) return 'freezing rain';
  if (SNOW.has(code)) return 'snow';
  if (STORM.has(code)) return 'thunderstorm';
  if (code <= 57) return 'drizzle';
  return 'rain';
}

/** Turn an Open-Meteo reply into a list of hours and days. */
export function parseForecast(raw) {
  const h = raw.hourly;
  const hours = h.time.map((time, i) => ({
    time,
    temp: h.temperature_2m[i],
    feels: h.apparent_temperature[i],
    wind: h.wind_speed_10m[i],
    precip: h.precipitation[i],
    snow: h.snowfall[i],
    code: h.weather_code[i],
    uv: h.uv_index?.[i] ?? 0,
    light: h.is_day?.[i] === 1,
  })).filter((x) => x.temp != null && x.feels != null);
  for (const x of hours) {
    x.chill = windChill(x.temp, x.wind);
    x.kind = ICE.has(x.code) ? 'ice' : SNOW.has(x.code) || x.snow > 0 ? 'snow' : STORM.has(x.code) ? 'storm' : x.precip > 0.1 ? 'rain' : 'dry';
    x.slippery = x.kind === 'ice' || x.kind === 'snow' || (x.precip > 0 && x.temp <= 1);
  }
  const days = raw.daily.time.map((date, i) => ({ date, low: raw.daily.apparent_temperature_min[i] })).filter((d) => d.low != null);
  return { hours, days, offset: raw.utc_offset_seconds ?? 0 };
}

/** Current hour at the forecast's place, as 'YYYY-MM-DDTHH:00'. */
export const placeHour = (forecast, now = Date.now()) =>
  new Date(now + forecast.offset * 1000).toISOString().slice(0, 13) + ':00';

export const nowIndex = (forecast, now) => {
  const i = forecast.hours.findIndex((h) => h.time >= placeHour(forecast, now));
  return i < 0 ? forecast.hours.length - 1 : i;
};

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`Weather service answered ${res.status}`);
  return res.json();
}

export async function fetchForecast({ lat, lon }) {
  const q = new URLSearchParams({
    latitude: lat.toFixed(2), longitude: lon.toFixed(2), timezone: 'auto',
    past_days: PAST_DAYS, forecast_days: FORECAST_DAYS,
    hourly: 'temperature_2m,apparent_temperature,wind_speed_10m,precipitation,snowfall,weather_code,uv_index,is_day',
    daily: 'apparent_temperature_min',
  });
  const f = parseForecast(await getJson(`${FORECAST}?${q}`));
  const today = placeHour(f).slice(0, 10);
  f.hours = f.hours.filter((h) => h.time.slice(0, 10) >= today);
  return f;
}

export async function searchPlace(name) {
  const data = await getJson(`${GEOCODE}?${new URLSearchParams({ name, count: 5, language: 'en' })}`);
  return (data.results ?? []).map((r) => ({
    name: r.name, region: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude, cc: r.country_code,
  }));
}
