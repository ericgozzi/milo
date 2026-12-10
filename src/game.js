// The game: the cat steals parts of the machine, and you have to talk or trade them back, one after the other.
import { reactive } from 'vue'
import { QUESTS } from './engine/cat.js'

export const PARTS = ['lamp', 'gear', 'tube', 'antenna', 'reel'] // in the order in which they are stolen
// The quests, in order. `reached` counts how many have begun; one more for the ending.
export const CHAPTERS = [
  { part: 'lamp', name: 'The red lamp', text: 'The cat wants something that costs nothing.' },
  { part: 'gear', name: 'The red wheel', text: 'The cat is hungry.' },
  { part: 'tube', name: 'The blue tube', text: 'The cat is cold.' },
  { part: 'antenna', name: 'The antenna', text: 'The cat cannot laugh.' },
  { part: 'reel', name: 'The tape reel', text: 'The cat cannot remember.' },
  { part: null, name: 'The name on the tape', text: 'The clock was there.' },
]
export const EVERY = 3 // messages to Mi-Lo before the next theft
export const THEFT_MS = 6000
export const RETURN_MS = 3600
export const HOME_MS = 4200
export const PAST_MS = 11000

const fresh = () => ({
  solved: [], // parts that are back in place
  missing: null, // the part that is not in the machine now
  cat: 'away', // away | window | home
  mouth: null, // what he carries
  calm: 0, // messages to Mi-Lo since the last theft
  scene: null, // { kind: 'wait' | 'theft' | 'return' | 'past' | 'home', part, start } while something is acted out
  mood: { trust: 0, cross: 0, turned: false },
  items: [], // what you carry: { id, kind }
  book: null, // id of the open book
  bookStep: null,
  openedAt: 0,
  tape: false, // the last part is back, and the name on the tape is missing
  clockStep: 'why', // why | how | set | done
  hands: null, // minutes after twelve, while the hands of the clock are loose
  lines: { cat: [], book: [], clock: [], blot: [] }, // { id, at, me, text, note }
  blot: null, // what you last saw in the picture
  reached: 0, // quests that have begun so far; see CHAPTERS
  said: [], // everything that you have said in this room, and to whom; see engine/you.js
})

export const game = reactive({
  round: 0, // goes up with every reset, so that pending scenes know they are over
  ...fresh(),
  // The quest that is going on, as an index of CHAPTERS, or -1 between two of them.
  get chapter() {
    if (this.missing) return PARTS.indexOf(this.missing)
    return this.tape && this.cat !== 'home' ? PARTS.length : -1
  },
  get catIsBusy() { return Boolean(this.scene) || this.cat !== 'away' },
  // What the cat would trade for, or what the clock needs, unless you already have it.
  get wanted() {
    const want = this.tape && ['why', 'how'].includes(this.clockStep) ? 'lever' : this.cat === 'window' && this.mouth === this.missing ? QUESTS[this.missing]?.wants : null
    return want && !this.items.some((i) => i.id === want) ? want : null
  },
  // What has to be done next, as a key of CLUES in script.js.
  get clue() {
    if (this.missing) {
      if (this.items.some((i) => i.id === this.missing)) return 'put'
      return this.items.length ? 'carry' : this.missing
    }
    if (!this.tape || this.cat === 'home') return null
    if (this.clockStep === 'done') return 'name'
    return this.clockStep !== 'set' && this.items.length ? 'lever' : this.clockStep
  },
})

// Everything that has to be remembered between two visits. What is being acted out is not part of it.
export const snapshot = () => Object.fromEntries(Object.keys(fresh()).filter((key) => key !== 'scene').map((key) => [key, game[key]]))

export function resetGame() {
  Object.assign(game, fresh())
  game.round++
}

const an = (word) => `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word}`
const NAMES = { lamp: 'The red lamp', gear: 'The red wheel', tube: 'The blue tube', antenna: 'The antenna', reel: 'The tape reel', spark: 'A spark', grin: 'A grin', cake: 'A madeleine', lever: 'A white lever' }
export const nameOf = ({ id, kind }) => NAMES[id] ?? `${an(kind)[0].toUpperCase()}${an(kind).slice(1)}`
