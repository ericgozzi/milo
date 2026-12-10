// Shared state: the conversation, what the machine is doing, and which trace is open.
import { computed, reactive, watch } from 'vue'
import { demoVisit } from './demo.js'
import { WAIT_MS } from './engine/book.js'
import { createSession, isCrisis, scan } from './engine/engine.js'
import { NOTICES } from './engine/script.js'
import { open, pack, unpack } from './engine/tape.js'
import { currentEvents, lookUp, outside, refreshEvents } from './events.js'
import { CHAPTERS, EVERY, game, HOME_MS, PARTS, PAST_MS, resetGame, RETURN_MS, snapshot, THEFT_MS } from './game.js'
import { forget, keep, kept, keeping } from './save.js'
import { refreshReading, station } from './weather.js'

export const GREETING = 'I am Mi-Lo. I work with the Rorschach method: you tell me what you see, and I ask you why. So, what is your problem?'
const STAGE_MS = 450
const CHAR_MS = 22
const SILENCE_MS = 45 * 1000
const CODE = /^\W*demo\W*$/i // said to Mi-Lo, this starts the demo; see demo.js

let session = open('session')
let typingTimer
let skip = false
let run = 0

export const doc = reactive({
  entered: false, // still outside the door
  opened: null, // when the door began to open
  back: false, // has been here before, and the story goes on
  inside: null, // whose thinking system you are in: milo | cat | clock | book | blot | you
  talk: 'milo', // who or what you are looking at: milo | cat | clock | shelf | book | blot
  draft: '',
  turns: [], // engine traces, in order
  pending: '', // sent, but not yet answered by the engine
  printing: null, // { id, text } while a reply is being typed out
  stage: null, // input | scan | reflect | memory | outside | output
  busy: false,
  lookingUp: null, // the word being looked up on Wikipedia
  typing: false,
  keyCode: 0,
  demo: false, // looking at the invented visit of demo.js
  quiet: false, // set once the safety rule has fired
  openTrace: null, // turn id shown inside Mi-Lo; null = latest
})

export const live = computed(() => scan(doc.talk === 'milo' ? doc.draft : ''))
export const latest = computed(() => doc.turns.at(-1) ?? null)

export function noteKey(key) {
  if (doc.talk !== 'milo') return
  if (key.length === 1) doc.keyCode = key.charCodeAt(0) & 0xff
  doc.typing = true
  clearTimeout(typingTimer)
  typingTimer = setTimeout(() => { doc.typing = false }, 500)
}

function world() {
  const now = new Date()
  if (game.missing === 'antenna') return { hour: now.getHours(), minute: now.getMinutes(), weather: null, events: [], missing: 'antenna', clue: game.clue }
  return { hour: now.getHours(), minute: now.getMinutes(), weather: station.reading && { ...station.reading }, events: currentEvents(), missing: game.missing, clue: game.clue }
}

// What Mi-Lo would have answered in turn `id` if the message had been another one. Nothing is looked up for this.
export function replay(id, input) {
  const other = createSession()
  for (const [method, given] of session.calls.slice(0, id - 1)) other[method](...given)
  const world = session.calls[id - 1][1][1]
  const lookup = world.lookup && input.includes(world.lookup.term) ? world.lookup : null
  return other.respond(input, { ...world, lookup })
}
// What the cat had taken from the machine at that time.
export const missingAt = (id) => {
  const [method, given] = session.calls[id - 1] ?? [] // one call per turn
  return method === 'respond' ? given[1].missing : null
}

// The machine shows only the steps this reply really went through.
function stagesOf(trace) {
  const reflected = trace.rule?.parts.some((p) => p.used && p.words.some((w) => w.changed))
  return [
    trace.input !== null && 'input',
    trace.input !== null && 'scan',
    reflected && 'reflect',
    (trace.memory.stored || trace.memory.recalled) && 'memory',
    trace.outside && 'outside',
    'output',
  ].filter(Boolean)
}

const wait = async (ms) => {
  const end = performance.now() + ms
  while (!skip && performance.now() < end) await new Promise((r) => setTimeout(r, Math.min(ms, 30)))
}

export async function submit() {
  if (doc.busy) { skip = true; return } // a second Enter finishes the current reply at once
  const input = doc.draft.trim()
  if (!input) return
  if (isCrisis(input)) doc.talk = 'milo' // whoever was being spoken to, this is for the safety rule
  if (doc.talk === 'shelf') return
  if (doc.talk !== 'milo') return sayTo(doc.talk, input)
  if (CODE.test(input) && !doc.quiet) {
    return startDemo()
  }
  if (!isCrisis(input)) game.said.push({ who: 'milo', text: input })
  const mine = ++run
  skip = matchMedia('(prefers-reduced-motion: reduce)').matches
  doc.busy = true
  doc.typing = false
  doc.draft = ''
  doc.pending = input
  doc.keyCode = 0

  doc.stage = 'input'
  const wanted = outside.lookUp && !['lamp', 'antenna'].includes(game.missing) ? session.wonder(input) : null
  if (wanted) Object.assign(doc, { lookingUp: wanted.term, stage: 'outside' })
  const [page] = await Promise.all([wanted && lookUp(wanted.term), refreshReading()])
  if (mine !== run) return
  doc.lookingUp = null
  refreshEvents()
  await play(session.call('respond', input, { ...world(), lookup: page && { ...page, ...wanted } }), mine)
}

// If the conversation stalls, Mi-Lo looks out of the window. Once per message, and never after a crisis.
let silence
function listenForSilence() {
  clearTimeout(silence)
  if (doc.quiet || latest.value?.input === null) return
  silence = setTimeout(() => {
    if (doc.busy || doc.draft || doc.talk !== 'milo' || game.scene || document.hidden || doc.inside) return listenForSilence()
    const trace = session.call('interrupt', world())
    if (!trace) return
    skip = matchMedia('(prefers-reduced-motion: reduce)').matches
    doc.busy = true
    play(trace, ++run)
  }, SILENCE_MS)
}

// Shows how the answer was made, step by step, and types it out.
async function play(trace, mine) {
  doc.openTrace = null
  doc.printing = { id: trace.id, text: '' }
  doc.pending = ''
  doc.turns.push(trace)

  if (trace.source === 'crisis') {
    doc.quiet = true // no show, and no more cat: the message appears immediately
  } else {
    for (const stage of stagesOf(trace)) {
      doc.stage = stage
      if (stage !== 'output') await wait(STAGE_MS)
      if (mine !== run) return
    }
    for (let i = 1; i <= trace.reply.length && !skip; i++) {
      doc.printing.text = trace.reply.slice(0, i)
      await wait(trace.stalled ? CHAR_MS * 3 : CHAR_MS)
      if (mine !== run) return
    }
  }
  doc.printing = null
  doc.stage = null
  doc.busy = false
  if (doc.quiet) {
    resetGame()
    cat = book = clock = blot = own = null
    forget()
  }
  else if (trace.input !== null) maybeSteal()
  listenForSilence()
}

// ---- The cat, the books, and what you carry ----

let cat
let book
let clock
let blot
let acting = false // something is about to happen by itself
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const atMilo = () => !doc.busy && !doc.inside && doc.talk === 'milo'
// Waits for a while, and then until `ready`. False if the game was reset in the meantime.
async function pause(ms, ready = () => true) {
  const { round } = game
  do await new Promise((r) => setTimeout(r, ms)); while (!ready() && round === game.round && (ms = 200))
  return round === game.round
}
const act = (kind, part) => { game.scene = { kind, part, start: performance.now() } }
const timeNow = () => new Date().toTimeString().slice(0, 8)
const showMood = ({ trust, cross, turned }) => Object.assign(game.mood, { trust, cross, turned })

function addLine(who, line) {
  game.lines[who].push({ id: `${who}-${game.round}-${game.lines[who].length}`, at: timeNow(), ...line })
  return game.lines[who].at(-1)
}

export function lookAt(who) {
  if (doc.busy || (who === 'cat' && game.cat !== 'window')) return
  if (who === 'clock' && !clock) {
    clock = open('clock')
    addLine('clock', clock.opening)
  }
  if (who === 'blot' && !blot) {
    blot = open('blot')
    addLine('blot', blot.opening)
  }
  if (doc.talk !== who) doc.draft = ''
  doc.talk = who
}
export const stepBack = () => lookAt(doc.talk === 'book' ? 'shelf' : 'milo')

export function openBook(id) {
  if (doc.busy) return
  clearTimeout(float)
  book = open('book', [id, game.wanted])
  Object.assign(game, { book: id, bookStep: book.opening.step, openedAt: performance.now() })
  game.lines.book = []
  addLine('book', book.opening)
  lookAt('book')
}

async function notice(text, stalled) {
  skip = still()
  doc.busy = true
  await play(session.call('notice', text, stalled), ++run)
}

// Every few messages, the cat takes the next part.
async function maybeSteal() {
  const part = PARTS.find((p) => !game.solved.includes(p))
  if (!part || game.missing || game.scene || ++game.calm < EVERY) return
  steal(part)
}

async function steal(part) {
  act('wait', part)
  if (!await pause(1500, atMilo)) return
  act('theft', part)
  if (!await pause(still() ? 0 : THEFT_MS, () => !doc.busy)) return
  Object.assign(game, { missing: part, scene: null, calm: 0 })
  reach(PARTS.indexOf(part) + 1)
  meetCat(part, part)
  notice(NOTICES[part].stolen, part === 'gear')
}

const reach = (n) => { game.reached = Math.max(game.reached, n) }
export const canPlay = () => !doc.busy && !game.scene && !acting && !doc.quiet

// Begins quest `n` again, as it was the first time. The story goes on from there; what you have said is kept.
export async function playChapter(n) {
  if (!canPlay() || n >= game.reached) return
  clearTimeout(float)
  cat = book = clock = null
  game.round++ // whatever was still going to happen does not
  const last = n === PARTS.length
  Object.assign(game, {
    solved: PARTS.slice(0, n), missing: null, cat: 'away', mouth: null, calm: 0, items: [], book: null, bookStep: null, tape: last, clockStep: 'why', hands: null,
    mood: { trust: 0, cross: 0, turned: false }, lines: { ...game.lines, cat: [], book: [], clock: [] },
  })
  Object.assign(doc, { inside: null, talk: 'milo', draft: '' })
  if (!last) return steal(PARTS[n])
  await notice(NOTICES.reel.returned)
  if (await pause(still() ? 0 : 4000)) meetCat('name', null)
}

function meetCat(about, mouth) {
  cat = open('cat', [about])
  Object.assign(game, { cat: 'window', mouth })
  game.lines.cat = []
  showMood(cat.opening)
  addLine('cat', cat.opening)
}

async function sayTo(who, input) {
  if (who === 'book') clearTimeout(float)
  const { round } = game
  addLine(who, { me: true, text: input })
  doc.draft = ''
  const answer = { cat, book, clock, blot }[who].call('respond', input, ...(who === 'clock' ? [{ quest: game.tape, now: timeNow().slice(0, 5) }] : []))
  game.said.push({ who, text: input, thought: answer.thought, ...(who === 'book' && { book: game.book, reply: answer.text }), ...(who === 'blot' && { seen: answer.seen }) })
  if (who === 'clock') return hearClock(answer)
  if (who === 'cat' && answer.done && !game.missing) acting = true
  if (!await speak(who, answer)) return
  if (who === 'cat' && answer.done) return game.missing ? letGo() : comeHome()
  if (answer.gives) game.items.push({ id: answer.gives, kind: answer.kind })
  if (answer.step === 'wait') waitForBite(round)
}

// ---- The clock ----

async function hearClock(answer) {
  if (answer.minutes !== undefined) {
    game.hands = answer.minutes
    return turnHands()
  }
  game.clockStep = answer.step
  return speak('clock', answer)
}

// The hands have been let go of, or a time was typed.
export async function turnHands() {
  const answer = !doc.busy && clock?.call('turnTo', game.hands)
  if (answer?.done) acting = true
  if (!answer || !await speak('clock', answer) || !answer.done) return
  game.clockStep = 'done'
  if (!await pause(still() ? 0 : 1200, () => !doc.inside)) return
  lookAt('milo')
  act('past', null)
  if (!await pause(PAST_MS, atMilo)) return
  Object.assign(game, { scene: null, hands: null })
  acting = false
  notice(NOTICES.past)
}

async function fitLever(item) {
  const answer = clock.call('take', item.id)
  game.clockStep = answer.step
  if (answer.done) {
    game.items = game.items.filter((i) => i !== item)
    const now = new Date()
    game.hands = (now.getHours() % 12) * 60 + now.getMinutes()
  }
  await speak('clock', answer)
}

// Types out what the cat, the clock or a book says. False if it was cut off.
async function speak(who, answer) {
  const mine = ++run
  skip = still()
  doc.busy = true
  await wait(STAGE_MS)
  if (mine !== run) return false
  if (who === 'cat') showMood(answer)
  else if (who === 'book') game.bookStep = answer.step
  else if (who === 'blot' && answer.seen) game.blot = answer.seen
  const line = addLine(who, { text: answer.text, note: answer.note, thought: answer.thought })
  doc.printing = { id: line.id, text: '' }
  for (let i = 1; i <= answer.text.length && !skip; i++) {
    doc.printing.text = answer.text.slice(0, i)
    await wait(CHAR_MS)
    if (mine !== run) return false
  }
  doc.printing = null
  doc.busy = false
  return true
}

let float
function waitForBite(round) {
  clearTimeout(float)
  float = setTimeout(() => {
    const line = round === game.round && game.book === 'angler' && book?.can('bite') && book.call('bite')
    if (!line) return
    game.bookStep = line.step
    addLine('book', line)
  }, WAIT_MS)
}

function letGo(instead = null) {
  game.items.push({ id: game.missing })
  game.mouth = instead
}

// Puts something you carry in front of the cat, the clock or Mi-Lo. False if it does not belong there.
export function give(item, who) {
  if (doc.busy || game.scene) return false
  if (who === 'milo' && item.id === game.missing) {
    game.items = game.items.filter((i) => i !== item)
    repair()
    return true
  }
  if (who === 'clock') {
    lookAt('clock')
    fitLever(item)
    return true
  }
  if (who !== 'cat' || game.cat !== 'window') return false
  lookAt('cat')
  offer(item)
  return true
}

async function offer(item) {
  const answer = game.mouth === game.missing ? cat.call('take', item.id) : { text: 'Not for me. Put it back where it was.', note: 'He looks at the machine.', trust: 2, cross: 0 }
  if (answer.done) game.items = game.items.filter((i) => i !== item)
  if (await speak('cat', answer) && answer.done) letGo(item.id)
}

async function repair() {
  const part = game.missing
  lookAt('milo')
  game.missing = null
  act('return', part)
  if (!await pause(still() ? 0 : RETURN_MS, () => !doc.busy)) return
  game.solved.push(part)
  // The last part is back. Now he only wants to be called by his name, and only the clock was there to hear it.
  const last = game.solved.length === PARTS.length
  Object.assign(game, { scene: null, cat: 'away', mouth: null, tape: last })
  await notice(NOTICES[part].returned)
  if (!last) return
  reach(CHAPTERS.length)
  if (await pause(still() ? 0 : 4000)) meetCat('name', null)
}

async function comeHome() {
  if (!await pause(still() ? 0 : 1500, () => !doc.inside)) return
  lookAt('milo')
  act('home', null)
  if (!await pause(still() ? 0 : HOME_MS, () => !doc.busy)) return
  Object.assign(game, { scene: null, cat: 'home' })
  reach(CHAPTERS.length + 1)
  acting = false
  await notice(NOTICES.home)
  if (await pause(still() ? 0 : 5000, atMilo)) notice(NOTICES.you)
}

export function restart() {
  run++
  clearTimeout(silence)
  clearTimeout(float)
  forget()
  resetGame()
  acting = false
  cat = book = clock = blot = own = null
  session = open('session')
  Object.assign(doc, { entered: false, opened: null, back: false, demo: false, inside: null, talk: 'milo', draft: '', pending: '', turns: [], printing: null, stage: null, busy: false, lookingUp: null, quiet: false, openTrace: null, keyCode: 0 })
}

// Into the head of whoever you are talking to. For Mi-Lo, at the answer `id`, or the latest one.
export function goInside(id = null) {
  if (doc.busy || game.scene) return
  doc.openTrace = id
  doc.inside = doc.talk
}
export function goInsideYou() {
  if (!doc.busy && !game.scene) doc.inside = 'you'
}

// ---- The next visit ----

const visit = () => ({
  talk: doc.talk, game: snapshot(),
  tapes: { session: pack(session), cat: pack(cat), book: pack(book), clock: pack(clock), blot: pack(blot) },
})
// Makes a visit the current one.
function load(data) {
  const tapes = Object.fromEntries(Object.entries(data.tapes).map(([who, tape]) => [who, unpack(tape)]))
  ;({ session, cat, book, clock, blot } = tapes)
  Object.assign(game, data.game, { openedAt: performance.now() })
  Object.assign(doc, { talk: data.talk, turns: session.results })
  // Whatever was on its way when the page was closed
  if (game.bookStep === 'wait') waitForBite(game.round)
  if (game.tape && game.cat === 'away') meetCat('name', null)
}

// Saved whenever nothing is being said or acted out. After a crisis, nothing is kept, and nothing of the demo either.
let saving
function save() {
  clearTimeout(saving)
  saving = setTimeout(() => {
    if (doc.busy || doc.quiet || doc.demo || game.scene || acting || !game.said.length) return
    keep(visit())
  }, 300)
}

function restore() {
  const data = kept()
  if (!data) return false
  try {
    // Sessions from before there were quests to choose from
    data.game.reached ??= data.game.cat === 'home' ? CHAPTERS.length + 1 : data.game.solved.length + (data.game.missing || data.game.tape ? 1 : 0)
    load(data)
  } catch {
    restart()
    return false
  }
  return true
}

// ---- The demo ----

// Your own visit waits here in the meantime, as text, so that nothing in the demo can change it.
let own = null
function swap(data) {
  run++
  clearTimeout(silence)
  clearTimeout(float)
  resetGame()
  Object.assign(doc, { inside: null, draft: '', pending: '', printing: null, stage: null, busy: false, lookingUp: null, openTrace: null, keyCode: 0 })
  load(data)
}
async function startDemo() {
  if (!canPlay() && !await pause(200, canPlay)) return // the cat may be in the middle of something
  if (!doc.demo) {
    own = JSON.stringify(visit())
    if (game.said.length) keep(JSON.parse(own))
  }
  doc.demo = true
  swap(demoVisit())
  notice(NOTICES.demo)
}
export function leaveDemo() {
  if (!own) return restart() // after a crisis, there is nothing to go back to
  const data = JSON.parse(own)
  own = null
  acting = false
  swap(data)
  doc.demo = false
  listenForSilence()
}

// Needs everything above to be there already
doc.back = restore()

watch([() => doc.busy, () => doc.demo, () => doc.talk, () => doc.turns.length, () => game.scene, () => game.items.length, () => game.hands, () => game.bookStep, () => game.cat, () => keeping.on, () => game.said.length], save)
