// What is going on in the world: public feeds, the moon and sun, and whatever passes the window.
// Nothing about the conversation is sent, except single words that are looked up on Wikipedia.
import { reactive } from 'vue'
import { game } from './game.js'
import { sightingAt } from './sightings.js'
import { station } from './weather.js'

const MAX_AGE = 15 * 60 * 1000
const MINUTE = 60 * 1000

export const outside = reactive({ quake: null, iss: null, kp: null, readAt: 0, lookUp: localStorageFlag() })

function localStorageFlag() {
  try { return localStorage.getItem('milo:lookup') !== 'off' } catch { return true }
}

export function setLookUp(on) {
  outside.lookUp = on
  try { localStorage.setItem('milo:lookup', on ? 'on' : 'off') } catch { /* lasts for this visit only */ }
}

async function getJson(url, ms = 6000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

const FEEDS = {
  // Very strong earthquakes are left out: they are no occasion for small talk.
  async quake() {
    const { features } = await getJson('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson')
    const hit = features.find((f) => f.properties.type === 'earthquake' && f.properties.mag < 6.5)
    return hit ? { place: hit.properties.place.replace(/^\d+ km \w+ of /, ''), mag: hit.properties.mag.toFixed(1) } : null
  },
  async iss() {
    const d = await getJson('https://api.wheretheiss.at/v1/satellites/25544')
    return { height: Math.round(d.altitude), speed: Math.round(d.velocity) }
  },
  async kp() {
    const rows = await getJson('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json')
    const kp = Number(rows.at(-1).Kp)
    return Number.isFinite(kp) ? kp : null
  },
}

// A feed that does not answer is simply left out.
export async function refreshEvents() {
  if (Date.now() - outside.readAt < MAX_AGE) return
  outside.readAt = Date.now()
  await Promise.all(Object.entries(FEEDS).map(async ([id, read]) => {
    try { outside[id] = await read() } catch { outside[id] = null }
  }))
}

// 0 = new moon, 0.5 = full moon. Counted from the new moon of 6 January 2000.
export const moonPhase = (now) => ((now / 86400000 - 10962.76) / 29.530588) % 1
const PHASES = ['new', 'a waxing crescent', 'half full, and growing', 'nearly full', 'full', 'just past full', 'half full, and shrinking', 'a waning crescent']

// Sunrise and sunset for the chosen city, or 7:00 and 19:00.
export function sunTimes(now) {
  if (station.reading?.sun) return station.reading.sun
  return { rise: new Date(now).setHours(7, 0, 0, 0), set: new Date(now).setHours(19, 0, 0, 0) }
}

// The events Mi-Lo can bring up right now: { id, wire, values } for the lines in script.js.
export function currentEvents(now = Date.now()) {
  const list = []
  const { quake, iss, kp } = outside
  const seen = sightingAt(now, { sun: sunTimes(now), weather: station.reading, catIsBusy: game.catIsBusy })
  if (seen) list.push({ id: 'sighting', wire: `Window / ${seen.name}`, values: { thing: seen.name } })
  if (quake) list.push({ id: 'quake', wire: `Earthquake / ${quake.place} / magnitude ${quake.mag}`, values: quake })
  if (iss) list.push({ id: 'iss', wire: `Space station / ${iss.height} km up / ${iss.speed} km/h`, values: iss })
  const phase = moonPhase(now)
  const name = PHASES[Math.round(phase * 8) % 8]
  const lit = Math.round((1 - Math.cos(phase * 2 * Math.PI)) * 50)
  list.push({ id: 'moon', wire: `Moon / ${lit}% lit`, values: { phase: name, lit } })
  if (kp !== null) list.push({ id: 'solar', wire: `Solar wind / Kp ${kp.toFixed(1)} of 9`, values: { kp: kp.toFixed(1), state: kp < 4 ? 'calm' : kp < 5 ? 'restless' : 'stormy' } })
  const left = Math.round((sunTimes(now).set - now) / MINUTE)
  if (station.reading?.sun && left > 1 && left < 120) list.push({ id: 'sunset', wire: `Sunset / in ${left} minutes`, values: { minutes: left, place: station.reading.place } })
  return list
}

// Returns { title, about, first, url }, or null if there is no clear article.
export async function lookUp(term) {
  try {
    const d = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(term.replace(/ /g, '_'))}?redirect=true`, 4000)
    if (d.type !== 'standard' || !d.description || /\b(name|surname|disambiguation)\b/i.test(d.description)) return null
    const first = d.extract.match(/^.{40,260}?[.!?](?=\s|$)/s)?.[0] ?? `${d.title}: ${d.description}.`
    return { title: d.title, about: d.description, first, url: d.content_urls.desktop.page }
  } catch {
    return null
  }
}
