<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { doc, GREETING, latest, live, lookAt, openBook, turnHands } from '../doc.js'
import { calm, eye, IN_MS, OUT_MS } from '../dive.js'
import { currentEvents, moonPhase, outside, sunTimes } from '../events.js'
import { game, HOME_MS, PAST_MS, RETURN_MS, THEFT_MS } from '../game.js'
import { sightingAt } from '../sightings.js'
import { station } from '../weather.js'
import { TELETYPE_EVERY } from '../engine/script.js'
import { drawReading } from '../scene/book.js'
import { drawPast } from '../scene/past.js'
import { EVENING } from '../engine/clock.js'
import { createBroken } from '../scene/broken.js'
import { drawThief, GRAB, seatOf } from '../scene/cat.js'
import { createHunt } from '../scene/hunt.js'
import { createKit } from '../scene/kit.js'
import { SKETCH_S, sketch } from '../scene/sketch.js'
import { MACHINE_H, MACHINE_W, drawMachine } from '../scene/machine.js'
import { foldsOf, hangOf, heightOf, printed } from '../scene/paper.js'
import { ABOVE, SIDE, drawRoom } from '../scene/room.js'
import { play } from '../sound.js'

const props = defineProps({
  useHeld: Function, // puts what you are holding here; false if your hands are empty
  holding: Boolean,
})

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

// Everything that Mi-Lo has said is on one strip of paper, which is never torn off. What is being printed now is at the top.
const paper = computed(() => {
  const done = doc.turns.filter((turn) => turn.source !== 'crisis' && turn.id !== doc.printing?.id).map((turn) => turn.reply)
  const older = [GREETING, ...done].reverse()
  if (dark.value || latest.value?.source === 'crisis') return { text: '', shown: 0, older }
  if (doc.stage === 'output' && doc.printing && latest.value?.id === doc.printing.id) return { text: latest.value.reply, shown: doc.printing.text.length, older }
  if (working.value) return { text: '', shown: 0, older }
  const [text, ...rest] = older
  return { text, shown: text.length, older: rest }
})
const before = computed(() => paper.value.older.reduce((sum, text) => sum + heightOf(text), 0))
const strip = { height: null, hang: 60, answers: 0, folds: 0 }
function feed(ease) {
  const { text, shown, older } = paper.value
  const goal = printed(text, shown)
  // When the next answer begins, the last one becomes the first of the old ones. Nothing moves until a line is printed.
  if (strip.height === null || older.length < strip.answers) strip.height = goal
  else if (older.length > strip.answers) strip.height = 0
  strip.answers = older.length
  strip.height = goal < strip.height ? goal : ease(strip.height, goal, 16)
  strip.hang = ease(strip.hang, hangOf(heightOf(text || older[0] || '')), 6)
  const folds = Math.floor(foldsOf(strip.height + before.value, strip.hang))
  if (folds === strip.folds + 1) play('rustle')
  strip.folds = folds
  return { text, shown, older, height: strip.height, before: before.value, hang: strip.hang }
}

// How many different things you have seen in the picture
const card = computed(() => new Set(game.said.map((s) => s.seen).filter(Boolean)).size)

const canvas = ref(null)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const motion = { near: 0, turn: 0, energy: 0, kick: 0 }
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

// ---- What the pointer does to the room, and the cat to the pointer ----
const broken = createBroken((what) => play(what))
const hunt = createHunt((what) => play(what))
let pointer = null // on the screen
const onPointer = (e) => { pointer = { x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' } }
const onLeave = () => { pointer = null }
onMounted(() => { addEventListener('pointermove', onPointer); addEventListener('pointerdown', onPointer); document.documentElement.addEventListener('pointerleave', onLeave) })
onBeforeUnmount(() => { removeEventListener('pointermove', onPointer); removeEventListener('pointerdown', onPointer); document.documentElement.removeEventListener('pointerleave', onLeave) })

// ---- Into the head, and out again ----
let dive = 0 // 0 in the room, 1 all the way in
let spot = null // where it goes in, in the room
function diving(kit, dt) {
  if (calm()) { dive = 0; return }
  dive = clamp(dive + (doc.inside ? dt * 1000 / (IN_MS * 0.7) : -dt * 1000 / OUT_MS))
  if (!dive || !spot) return
  const zoom = 16 ** (doc.inside ? dive ** 2 : dive)
  kit.ctx.translate(spot.x, spot.y)
  kit.ctx.scale(zoom, zoom)
  kit.ctx.translate(-spot.x, -spot.y)
}
// Remembers that place on the screen, so that the inside can open there.
function lookInto(x, y) {
  spot = { x, y }
  if (dive) return
  const at = toScreen(x, y)
  Object.assign(eye, { x: at.x / innerWidth, y: at.y / innerHeight })
}

function draw(ms) {
  frame = requestAnimationFrame(draw)
  const el = canvas.value
  const { clientWidth, clientHeight } = el.parentElement
  if (!clientWidth) return
  const still = reduced.matches
  if (still && ms - last < 500) return
  // Without its wheel, the picture stutters as well.
  if (broken.much.gear > 0.6 && doc.talk === 'milo' && !doc.inside && !dive && !game.scene && ms - last < 85) return
  const dt = Math.min(0.1, (ms - last) / 1000)
  last = ms
  if (!still) t += dt * broken.pace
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
  broken.update(dt, dark.value || past ? null : missing, still || dark.value)
  motion.turn += still || missing === 'gear' ? 0 : dt * motion.energy * 5
  motion.kick = Math.max(0, motion.kick - dt * 3.2)
  const sheet = feed(ease)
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
    Object.assign(camera, { x: rw / 2, y: rh / 2, z: 1 })
    view = { unit: scale / dpr, rw, rh }
    lookInto(rw / 2, rh / 2)
    diving(kit, dt)
    drawReading(kit, rw, rh, t, { book: game.book, step: game.bookStep, age: still ? 9 : age })
    spots = []
    return
  }

  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, rw, rh)
  ctx.translate(rw / 2, rh / 2)
  ctx.scale(camera.z * broken.mirror, camera.z)
  ctx.translate(-camera.x, -camera.y)
  diving(kit, dt)
  const sight = worldAt(now)
  if (past) Object.assign(sight, { hands: past < 0.12 ? (EVENING + (1 - past / 0.12) ** 2 * 3600) % 720 : EVENING, sighting: null })
  if (negative) Object.assign(sight, { code: 61, light: 0, wind: 18 })
  // When you come in, all of this is drawn before your eyes.
  const since = doc.opened === null ? 0 : (performance.now() - doc.opened) / 1000 - 0.5
  const here = pointer && roomAt(pointer.x, pointer.y)
  let room
  let cat
  const scenery = () => {
    room = drawRoom(kit, rw, rh, t, sight, { x, y, w: MACHINE_W }, (i) => (still ? 0 : broken.loose(t, i)))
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
      paper: sheet,
      missing,
      party,
      motion,
    })
    ctx.restore()
    broken.erase(kit, rw, rh, dt, here, still)
    const awake = doc.talk === 'milo' && game.cat === 'window' && !scene && !doc.inside && doc.entered && !props.holding && !dark.value
    const prey = still ? null : hunt(dt, pointer?.mouse ? here : null, { home: seatOf(room.sill, motion.near), floor: rh - 5, sill: room.sill, play: awake })
    caught.value = Boolean(awake && prey?.caught)
    cat = drawThief(kit, t, game, p, motion.near, room.sill, { x, y: y - 1 }, prey, still || doc.talk !== 'milo' ? null : here)
  }
  if (since < SKETCH_S && !still) sketch(ctx, since, scenery)
  else scenery()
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
  const into = { cat: cat && [cat.x + cat.w / 2, cat.y + cat.h * 0.3], clock: [clock.x, clock.y], blot: [blot.x + blot.w / 2, blot.y + blot.h / 2] }[doc.talk]
  lookInto(...(into ?? [x + 94, y + 61.5]))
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

  // Bad reception, and traces of a moment ago, lie over the finished picture.
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  broken.cover(kit, el, rw, rh, scale, t, still)
}

const roomAt = (clientX, clientY) => { const [x, y] = toRoom(clientX, clientY); return { x, y } }
const caught = ref(false) // the cat has the pointer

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
const toScreen = (x, y) => {
  const box = canvas.value.getBoundingClientRect()
  return { x: box.left + ((x - camera.x) * camera.z * Math.sign(broken.mirror) + view.rw / 2) * view.unit, y: box.top + ((y - camera.y) * camera.z + view.rh / 2) * view.unit }
}
function toRoom(clientX, clientY) {
  const box = canvas.value.getBoundingClientRect()
  const px = (((clientX - box.left) / view.unit - view.rw / 2) / camera.z) * Math.sign(broken.mirror) + camera.x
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
  if (!spot || props.useHeld(spot.who)) return
  if (spot.who === 'book') openBook(spot.id)
  else if (spot.who !== 'milo' || doc.talk === 'milo') lookAt(spot.who)
}
// Who is at this place on the screen, if it is inside the picture
defineExpose({ whoAt: (x, y) => (document.elementFromPoint(x, y) === canvas.value ? spotAt(x, y)?.who : undefined) })

watch(() => [station.reading, outside.quake, outside.iss, outside.kp], () => { ticker = '' })
onMounted(() => { frame = requestAnimationFrame(draw) })
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <div class="relative h-full overflow-hidden">
    <canvas
      ref="canvas" class="block size-full" :class="{ 'cursor-none': caught, 'cursor-pointer': hover, 'cursor-grab touch-none': loose }" role="img"
      aria-label="Line drawing of a 1960s computer on a pedestal, with dials, vacuum tubes, tape reels, pistons and lamps that light up in colour while it works. It stands in a room with a bookcase, a clock showing the local time, and a window showing the weather."
      @click="onClick" @pointermove="onMove" @pointerdown="onDown" @pointerup="onUp" @pointercancel="onUp" @pointerleave="hover = null"
    />
  </div>
</template>
