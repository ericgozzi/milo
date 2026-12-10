<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { doc, GREETING, goInside, goInsideYou, latest, live, lookAt, openBook, stepBack, turnHands } from '../doc.js'
import { currentEvents, moonPhase, outside, sunTimes } from '../events.js'
import { CHAPTERS, game, HOME_MS, PAST_MS, RETURN_MS, THEFT_MS } from '../game.js'
import { sightingAt } from '../sightings.js'
import { station } from '../weather.js'
import { TELETYPE_EVERY } from '../engine/script.js'
import TheInventory from './TheInventory.vue'
import { drawReading } from '../scene/book.js'
import { drawPast } from '../scene/past.js'
import { EVENING } from '../engine/clock.js'
import { drawThief, GRAB } from '../scene/cat.js'
import { createKit } from '../scene/kit.js'
import { MACHINE_H, MACHINE_W, drawMachine, paperLength } from '../scene/machine.js'
import { ABOVE, SIDE, drawRoom } from '../scene/room.js'

const HEADROOM = 8
const DAY = 24 * 60 * 60 * 1000
const NOTHING = { words: 0, keywords: 0, topRank: 0, pronouns: 0 }
const clamp = (v) => Math.min(1, Math.max(0, v))

// Goes dark for anything serious: no light show around a crisis.
const dark = computed(() => live.value.crisis || (latest.value?.source === 'crisis' && !doc.draft))
const shown = computed(() => (dark.value ? NOTHING : live.value))
// After a reply, the rank dial keeps pointing at the keyword that produced it.
const rank = computed(() => (doc.draft || dark.value ? shown.value.topRank : latest.value?.rule?.rank ?? 0))

// Mi-Lo itself is at work, not the cat or the book.
const working = computed(() => doc.busy && doc.talk === 'milo')

// The last reply stays on the paper until the next message tears it off.
const paper = computed(() => {
  if (dark.value || latest.value?.source === 'crisis') return { text: '', shown: 0 }
  if (doc.stage === 'output' && doc.printing && latest.value?.id === doc.printing.id) return { text: latest.value.reply, shown: doc.printing.text.length }
  if (working.value) return { text: '', shown: 0 }
  const text = latest.value?.reply ?? GREETING
  return { text, shown: text.length }
})

// How many different things you have seen in the picture
const card = computed(() => new Set(game.said.map((s) => s.seen).filter(Boolean)).size)

const canvas = ref(null)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const motion = { near: 0, turn: 0, energy: 0, kick: 0 }
let length = 10
let dials = [0, 0]
let ticker = ''
let t = 0
let last = 0
let frame

watch(() => doc.stage, (stage) => { if (stage && !dark.value && !reduced.matches) motion.kick = 1 })

// Daylight fades over 80 minutes around sunrise and sunset.
function worldAt(now) {
  const sun = sunTimes(now)
  const light = clamp((now - sun.rise) / 4.8e6 + 0.5) * clamp((sun.set - now) / 4.8e6 + 0.5)
  const night = DAY - (sun.set - sun.rise)
  const weather = station.reading
  return {
    now, light,
    day: clamp((now - sun.rise) / (sun.set - sun.rise)),
    night: clamp((now > sun.set ? now - sun.set : now - sun.set + DAY) / night),
    moon: moonPhase(now),
    code: weather?.code ?? 1,
    wind: weather?.wind ?? 6,
    kp: outside.kp ?? 0,
    sighting: reduced.matches ? null : sightingAt(now, { sun, weather, catIsBusy: game.catIsBusy }),
    hover: hover.value,
    open: null,
    hands: game.hands,
    blot: game.blot,
    card: card.value,
  }
}

function draw(ms) {
  frame = requestAnimationFrame(draw)
  const el = canvas.value
  const { clientWidth, clientHeight } = el.parentElement
  if (!clientWidth) return
  const still = reduced.matches
  if (still && ms - last < 500) return
  const dt = Math.min(0.1, (ms - last) / 1000)
  last = ms
  if (!still) t += dt
  const ease = (from, to, speed) => (still ? to : from + (to - from) * (1 - Math.exp(-dt * speed)))

  const dpr = Math.min(2, devicePixelRatio)
  const [w, h] = [Math.round(clientWidth * dpr), Math.round(clientHeight * dpr)]
  if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h })
  // The window and clock hang beside the machine or above it, whichever leaves the machine larger.
  const beside = Math.min(w / (MACHINE_W + SIDE * 2), h / (MACHINE_H + HEADROOM))
  const above = Math.min(w / (MACHINE_W + 16), h / (MACHINE_H + ABOVE))
  const scale = Math.max(beside, above)

  // Busy parts speed up and wind down instead of switching on and off.
  const { scene } = game
  const p = scene ? clamp((performance.now() - scene.start) / { wait: 1, theft: THEFT_MS, return: RETURN_MS, home: HOME_MS, past: PAST_MS }[scene.kind]) : 0
  const missing = game.missing ?? (scene?.kind === 'theft' && p > GRAB ? scene.part : null)
  const party = scene?.kind === 'return' && p < 0.8
  // Going back: the hands race to the evening, then everything is as it was, like a photographic negative.
  const past = scene?.kind === 'past' ? p : 0
  const negative = past > 0.12 && past < 0.94
  const busy = dark.value || negative ? 0 : party ? 1 : working.value ? 1 : doc.typing ? 0.65 : 0.12
  motion.energy = ease(motion.energy, busy, 5)
  motion.near = ease(motion.near, scene ? motion.near : game.mood.trust, 3)
  motion.turn += still || missing === 'gear' ? 0 : dt * motion.energy * 5
  motion.kick = Math.max(0, motion.kick - dt * 3.2)
  const goal = paperLength(paper.value.text, paper.value.shown)
  length = ease(length, goal, length < goal ? 12 : 16)
  // Rank is compressed so that 0 to 10 stays readable.
  dials = [ease(dials[0], Math.sqrt(clamp(rank.value / 50)), 8), ease(dials[1], clamp(shown.value.words / 20), 8)]

  const now = Date.now()
  if (!ticker || t % 60 < dt || still) {
    const r = station.reading
    ticker = [r ? `${r.place} ${Math.round(r.temp)}°` : 'No city set', ...currentEvents(now).filter((e) => e.id !== 'sighting').map((e) => e.wire)].join('  +  ')
  }

  const ctx = el.getContext('2d')
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  const [rw, rh] = [w / scale, h / scale]
  // News of an earthquake shakes the room.
  if (!still && doc.busy && latest.value?.outside?.trigger === 'quake') {
    ctx.translate(Math.sin(t * 47) * 1.1, Math.sin(t * 39) * 0.8)
  }
  const kit = createKit(ctx)
  const x = (rw - MACHINE_W) / 2
  const y = rh - MACHINE_H

  // An open book fills the whole view, once the camera has reached the bookcase.
  if (doc.talk === 'book' && game.book) {
    const age = (performance.now() - game.openedAt) / 1000
    drawReading(kit, rw, rh, t, { book: game.book, step: game.bookStep, age: still ? 9 : age })
    spots = []
    return
  }

  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, rw, rh)
  ctx.translate(rw / 2, rh / 2)
  ctx.scale(camera.z, camera.z)
  ctx.translate(-camera.x, -camera.y)
  const sight = worldAt(now)
  if (past) Object.assign(sight, { hands: past < 0.12 ? (EVENING + (1 - past / 0.12) ** 2 * 3600) % 720 : EVENING, sighting: null })
  if (negative) Object.assign(sight, { code: 61, light: 0, wind: 18 })
  const room = drawRoom(kit, rw, rh, t, sight, { x, y, w: MACHINE_W })
  ctx.save()
  ctx.translate(x, y - 1)
  drawMachine(kit, t, {
    stage: doc.stage,
    typing: doc.typing,
    keyCode: doc.keyCode,
    dark: dark.value,
    rank: dials[0],
    words: dials[1],
    keywords: shown.value.keywords,
    pronouns: shown.value.pronouns,
    misses: latest.value?.misses.count ?? 0,
    every: TELETYPE_EVERY,
    weatherWord: shown.value.weather && doc.typing,
    stored: latest.value?.memory.stack.length ?? 0,
    storing: shown.value.memory,
    ticker,
    paper: { ...paper.value, length },
    missing,
    party,
    motion,
  })
  ctx.restore()
  const cat = drawThief(kit, t, game, p, motion.near, room.sill, { x, y: y - 1 })
  if (negative) drawPast(kit, t, (past - 0.12) / 0.82, { x, y: y - 1 }, rw, rh)

  // The camera moves towards whatever you are talking to.
  const { sill, shelf, clock, blot } = room
  const shot = {
    cat: { x: sill.x - 2, y: sill.y - 66, w: sill.w + 4, h: 74 },
    clock: { x: clock.x - clock.r - 8, y: clock.y - clock.r - 4, w: clock.r * 2 + 16, h: clock.r * 2 + 10 },
    blot: { x: blot.x - blot.w * 0.2, y: blot.y - blot.h * 0.24, w: blot.w * 1.4, h: blot.h * 1.36, free: true },
    shelf: { x: shelf.x - 3, y: shelf.y - 1, w: shelf.w + 6, h: shelf.h + 3 },
  }[doc.talk] ?? { x: 0, y: 0, w: rw, h: rh }
  const z = Math.max(1, Math.min(rw / shot.w, rh / shot.h))
  const within = (v, size) => (shot.free ? v : Math.min(size - size / 2 / z, Math.max(size / 2 / z, v)))
  const speed = camera.x === null ? Infinity : 6
  camera.z = ease(camera.z, z, speed)
  camera.x = ease(camera.x ?? rw / 2, within(shot.x + shot.w / 2, rw), speed)
  camera.y = ease(camera.y ?? rh / 2, within(shot.y + shot.h / 2, rh), speed)

  face = clock
  view = { unit: scale / dpr, rw, rh }
  spots = [
    ...(doc.talk === 'shelf' ? shelf.books.map((b) => ({ ...b, who: 'book' })) : [{ who: 'shelf', ...shelf }]),
    cat && { who: 'cat', ...cat },
    { who: 'clock', x: clock.x - clock.r, y: clock.y - clock.r, w: clock.r * 2, h: clock.r * 2 + (x >= SIDE - 1 ? 42 : 0) },
    { who: 'blot', ...blot },
    { who: 'milo', x, y, w: MACHINE_W, h: MACHINE_H },
  ].filter(Boolean)
}

const camera = { x: null, y: null, z: 1 }
let view = { unit: 1, rw: 1, rh: 1 }
let spots = []
let face = null // the clock: { x, y, r }
const hover = ref(null) // the book under the pointer

// What is at this place on the screen? { who, id } or undefined.
const spotAt = (clientX, clientY) => {
  const [px, py] = toRoom(clientX, clientY)
  return spots.find((s) => px > s.x && px < s.x + s.w && py > s.y && py < s.y + s.h)
}
function toRoom(clientX, clientY) {
  const box = canvas.value.getBoundingClientRect()
  const px = ((clientX - box.left) / view.unit - view.rw / 2) / camera.z + camera.x
  const py = ((clientY - box.top) / view.unit - view.rh / 2) / camera.z + camera.y
  return [px, py]
}

// Once the hands of the clock are loose, they follow the pointer. The small hand follows the big one.
const loose = computed(() => doc.talk === 'clock' && game.clockStep === 'set')
let turning = null // the last angle of the pointer
function angleAt(e) {
  const [px, py] = toRoom(e.clientX, e.clientY)
  return Math.atan2(py - face.y, px - face.x)
}
function onDown(e) {
  if (!loose.value || doc.busy) return
  turning = angleAt(e)
  e.currentTarget.setPointerCapture(e.pointerId)
}
function onUp() {
  if (turning === null) return
  turning = null
  game.hands = Math.round(game.hands) % 720
  turnHands()
}
function onMove(e) {
  if (turning !== null) {
    const angle = angleAt(e)
    const by = Math.atan2(Math.sin(angle - turning), Math.cos(angle - turning))
    turning = angle
    game.hands = (game.hands + (by / Math.PI) * 30 + 720) % 720
    return
  }
  const spot = spotAt(e.clientX, e.clientY)
  hover.value = spot?.who === 'book' ? spot.id : null
}
function onClick(e) {
  const spot = spotAt(e.clientX, e.clientY)
  if (!spot || inventory.value.useHeld(spot.who)) return
  if (spot.who === 'book') openBook(spot.id)
  else if (spot.who !== 'milo' || doc.talk === 'milo') lookAt(spot.who)
}
const inventory = ref(null)

watch(() => [station.reading, outside.quake, outside.iss, outside.kp], () => { ticker = '' })
onMounted(() => { frame = requestAnimationFrame(draw) })
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <div class="relative h-full overflow-hidden">
    <canvas
      ref="canvas" class="block size-full" :class="{ 'cursor-pointer': hover, 'cursor-grab touch-none': loose }" role="img"
      aria-label="Line drawing of a 1960s computer on a pedestal, with dials, vacuum tubes, tape reels, pistons and lamps that light up in colour while it works. It stands in a room with a bookcase, a clock showing the local time, and a window showing the weather."
      @click="onClick" @pointermove="onMove" @pointerdown="onDown" @pointerup="onUp" @pointercancel="onUp" @pointerleave="hover = null"
    />
    <button v-if="doc.talk !== 'milo'" class="btn absolute top-3 left-3" :disabled="doc.busy" @click="stepBack">{{ doc.talk === 'book' ? 'Close the book' : 'Step back' }}</button>
    <div v-if="doc.talk !== 'shelf' && !game.scene" class="absolute flex gap-2" :class="doc.talk === 'milo' ? 'bottom-1 left-1/2 -translate-x-1/2 text-sm whitespace-nowrap sm:bottom-3' : 'top-3 right-3'">
      <button class="btn" :class="{ 'py-0.5': doc.talk === 'milo' }" :disabled="doc.busy" @click="goInside()">Enter its thinking system</button>
      <button v-if="doc.talk === 'milo' && game.reached > CHAPTERS.length" class="btn py-0.5" :disabled="doc.busy" @click="goInsideYou">Enter yours</button>
    </div>
    <TheInventory ref="inventory" :target-at="(x, y) => spotAt(x, y)?.who" />
  </div>
</template>
