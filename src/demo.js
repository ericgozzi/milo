// The demo: a visit that has already happened. Nora is invented, and so is everything that she says, but the answers are
// not: the real engines give them, here and now. The result looks like a saved session, one word before the ending.
import { open, pack } from './engine/tape.js'
import { NOTICES } from './engine/script.js'
import { CHAPTERS, PARTS } from './game.js'

const RAIN = { place: 'the demo', temp: 7, code: 61, wind: 14, isDay: false, drop: 0 }
const LIGHTHOUSE = {
  term: 'lighthouse', asked: true, title: 'Lighthouse', about: 'Structure designed to emit light to aid navigation',
  first: 'A lighthouse is a tower, building, or other type of physical structure designed to emit light from a system of lamps and lenses and to serve as a beacon for navigational aid for maritime pilots at sea or on inland waterways.',
  url: 'https://en.wikipedia.org/wiki/Lighthouse',
}

// Three messages to Mi-Lo, then the cat takes a part, then one more message while it is missing, and then how she got it back.
const VISIT = [
  { milo: ['I cannot sleep', 'I always dream about a lighthouse', 'My sister says that I work too much'], broken: 'I am tired of being sensible', cat: ['Give it back', 'You are beautiful', 'You are very soft', 'And clever'] },
  { milo: ['My sister never calls me', 'I am afraid of the telephone', 'It has been raining all day'], broken: 'I never know what to say', book: ['angler', 'a trout', 'a worm', null, 'pull'] },
  { milo: ['What is a lighthouse?', 'My grandfather was the keeper of the lighthouse', 'I miss my grandfather'], broken: 'My grandfather always listened to me', book: ['frankenstein', 'I will stay', 'I would call you Emil'] },
  { milo: ['Why are you called Mi-Lo?', 'I want to go back to the sea', 'Perhaps I am a little lonely'], broken: 'Is it still raining?', book: ['alice', 'Out of here', 'I do not know'] },
  { milo: ['My sister has the key of the lighthouse', 'I never ask her for anything', 'I wish I was braver'], broken: 'We have talked about my sister', book: ['swann', 'Pancakes with too much salt', 'My grandfather and my sister'] },
]
const PICTURE = ['a moth', 'two sisters', 'a lighthouse', 'my grandfather in his coat', 'What are you?', 'a telephone']
const CLOCK = ['Please go back', 'It is for the cat']
const CAT = ['Are you cold out there?', 'You look clever tonight', 'DO YOU HAVE A NAME', 'I had a name for you once, but I forgot it']

export function demoVisit() {
  const said = []
  const lines = { cat: [], book: [], clock: [], blot: [] }
  let seconds = 18 * 3600 + 120
  const at = () => [(seconds += 23) / 3600, (seconds / 60) % 60, seconds % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':')
  const line = (who, l) => lines[who].push({ id: `${who}-demo-${lines[who].length}`, at: at(), ...l })
  const heard = (who, { text, note, thought }) => line(who, { text, note, thought })
  // She says something to the cat, the clock, a book or the picture.
  function tell(who, tape, text, more = {}, ...world) {
    line(who, { me: true, text })
    const answer = tape.call('respond', text, ...world)
    heard(who, answer)
    said.push({ who, text, thought: answer.thought, ...more, ...(who === 'book' && { reply: answer.text }), ...(who === 'blot' && { seen: answer.seen }) })
    return answer
  }
  function read(id, wanted, messages) {
    const book = open('book', [id, wanted])
    lines.book = []
    heard('book', book.opening)
    for (const text of messages) text === null ? heard('book', book.call('bite')) : tell('book', book, text, { book: id })
    return book
  }

  const session = open('session')
  const toMilo = (text, missing = null) => {
    said.push({ who: 'milo', text })
    const weather = missing === 'antenna' ? null : RAIN
    const lookup = text === VISIT[2].milo[0] ? LIGHTHOUSE : null
    session.call('respond', text, { hour: 18, minute: 40, weather, events: [], missing, clue: null, lookup })
  }

  const blot = open('blot')
  heard('blot', blot.opening)
  for (const text of PICTURE) tell('blot', blot, text)

  const WANTS = { gear: 'fish', tube: 'spark', antenna: 'grin', reel: 'cake' }
  VISIT.forEach(({ milo, broken, cat, book }, i) => {
    const part = PARTS[i]
    for (const text of milo) toMilo(text)
    session.call('notice', NOTICES[part].stolen, part === 'gear')
    toMilo(broken, part)
    if (cat) {
      const thief = open('cat', [part])
      for (const text of cat) tell('cat', thief, text)
    }
    if (book) read(book[0], WANTS[part], book.slice(1))
    session.call('notice', NOTICES[part].returned)
  })

  const clock = open('clock')
  heard('clock', clock.opening)
  for (const text of CLOCK) tell('clock', clock, text, {}, { quest: true, now: '18:55' })
  const last = read('time', 'lever', ['No', 'Back, please'])
  heard('clock', clock.call('take', 'lever'))
  heard('clock', clock.call('turnTo', 7 * 60))
  heard('clock', clock.call('turnTo', 7 * 60 + 10))
  session.call('notice', NOTICES.past)

  // The cat is back at the window, and only his name is missing.
  lines.cat = []
  const cat = open('cat', ['name'])
  heard('cat', cat.opening)
  let mood = cat.opening
  for (const text of CAT) mood = tell('cat', cat, text)

  return {
    talk: 'milo',
    game: {
      solved: [...PARTS], missing: null, cat: 'window', mouth: null, calm: 0, scene: null, items: [], hands: null,
      mood: { trust: mood.trust, cross: mood.cross, turned: mood.turned }, book: 'time', bookStep: 'done', tape: true, clockStep: 'done',
      lines, blot: said.findLast((s) => s.seen).seen, reached: CHAPTERS.length + 1, said,
    },
    tapes: Object.fromEntries(Object.entries({ session, cat, book: last, clock, blot }).map(([who, tape]) => [who, pack(tape)])),
  }
}
