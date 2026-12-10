// Things that pass the window. Which one, and when, follows from the clock, so the picture and Mi-Lo always agree.
const SLOT = 22 * 1000 // a new chance every 22 seconds
const VISIBLE = 15 * 1000

const dry = (w) => !w || w.code < 45
const THINGS = [
  { id: 'birds', name: 'a flock of birds', when: (night, w) => !night && (!w || w.code < 95) },
  { id: 'plane', name: 'an aeroplane', when: () => true },
  { id: 'balloon', name: 'a hot air balloon', when: (night, w) => !night && dry(w) && (!w || w.wind < 25) },
  { id: 'cat', name: 'a cat', when: () => true },
  { id: 'train', name: 'a train', when: () => true },
  { id: 'kite', name: 'a lost kite', when: (night, w) => !night && dry(w) },
  { id: 'satellite', name: 'the space station', when: (night, w) => night && dry(w) },
  { id: 'bat', name: 'a bat', when: (night) => night },
  { id: 'saucer', name: 'something round and silver', when: (night) => night },
  { id: 'umbrella', name: 'a flying umbrella', when: (night, w) => w && w.code >= 51 },
]

// { id, name, progress: 0 to 1, flip } while something is in view, otherwise null.
// The cat does not walk past while he is busy stealing (`catIsBusy`).
export function sightingAt(now, { sun, weather, catIsBusy }) {
  const slot = Math.floor(now / SLOT)
  const progress = (now % SLOT) / VISIBLE
  if (progress > 1) return null
  const night = now < sun.rise || now > sun.set
  const possible = THINGS.filter((s) => s.when(night, weather))
  const { id, name } = possible[(slot * 7 + Math.floor(slot / 5)) % possible.length]
  if (id === 'cat' && catIsBusy) return null
  return { id, name, progress, flip: slot % 2 === 1 }
}
