import { reactive } from 'vue'

const KEY = 'milo:station'
const MAX_AGE = 15 * 60 * 1000

export const station = reactive({
  current: load(), // { place, lat, lon }
  reading: null, // { place, temp, code, wind, isDay, drop }
  readAt: 0,
  busy: false,
  error: '',
})

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null }
}

function save() {
  try {
    if (station.current) localStorage.setItem(KEY, JSON.stringify(station.current))
    else localStorage.removeItem(KEY)
  } catch { /* storage unavailable: the station lasts for this visit only */ }
}

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// Keeps the reading fresh. A failed or outdated reading becomes null, and Mi-Lo uses the clock.
export async function refreshReading() {
  const at = station.current
  if (!at || (station.reading && Date.now() - station.readAt < MAX_AGE)) return
  try {
    const { current, hourly, daily } = await getJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${at.lat}&longitude=${at.lon}` +
      '&current=temperature_2m,weather_code,wind_speed_10m,is_day&hourly=temperature_2m&past_hours=3&forecast_hours=1&daily=sunrise,sunset&forecast_days=1&timeformat=unixtime&timezone=auto')
    if (station.current !== at) return
    station.reading = {
      place: at.place,
      temp: current.temperature_2m,
      code: current.weather_code,
      wind: current.wind_speed_10m,
      isDay: current.is_day === 1,
      sun: { rise: daily.sunrise[0] * 1000, set: daily.sunset[0] * 1000 },
      drop: (hourly.temperature_2m[0] ?? current.temperature_2m) - current.temperature_2m,
    }
    station.readAt = Date.now()
    station.error = ''
  } catch {
    if (station.current !== at) return
    station.reading = null
    station.error = 'The weather service did not answer. Using the clock for now.'
  }
}

async function use(next) {
  station.current = next
  station.reading = null
  save()
  await refreshReading()
}

async function attempt(task) {
  station.busy = true
  station.error = ''
  try { await task() } finally { station.busy = false }
  return Boolean(station.reading)
}

export const setCity = (name) => attempt(async () => {
  let hit
  try {
    const data = await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=${encodeURIComponent(name)}`)
    hit = data.results?.[0]
  } catch {
    station.error = 'The city search did not answer. Try again in a moment.'
    return
  }
  if (!hit) station.error = `No city found for “${name}”. Check the spelling.`
  else await use({ place: hit.name, lat: hit.latitude, lon: hit.longitude })
})

export const locate = () => attempt(async () => {
  let pos
  try {
    pos = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { timeout: 10000 }))
  } catch {
    station.error = 'Your location is not available. Type a city instead.'
    return
  }
  // About 10 km precision is plenty for weather.
  await use({ place: 'your area', lat: pos.coords.latitude.toFixed(1), lon: pos.coords.longitude.toFixed(1) })
})

export function clearStation() {
  station.current = null
  station.reading = null
  station.error = ''
  save()
}
