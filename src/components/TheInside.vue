<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import RuleBrowser from './RuleBrowser.vue'
import TheReport from './TheReport.vue'
import { doc, latest, missingAt, replay } from '../doc.js'
import { createSession } from '../engine/engine.js'
import { TITLE } from '../engine/library.js'
import { portrait } from '../engine/you.js'
import { game } from '../game.js'
import * as blot from '../inside/blot.js'
import * as book from '../inside/book.js'
import * as cat from '../inside/cat.js'
import * as clock from '../inside/clock.js'
import * as milo from '../inside/milo.js'
import * as you from '../inside/you.js'
import { createKit } from '../scene/kit.js'

// The thinking system of whoever you are talking to. Each one is drawn by its own module in src/inside, which turns what
// really happened into `steps` to walk through, and draws the place. Here is what they share: the camera, the caption, the buttons.
const INSIDE = { milo, cat, clock, book, blot, you }
const who = doc.inside
const inside = INSIDE[who]
const isMilo = who === 'milo'

// Before the first message, Mi-Lo's factory shows a worked example.
const example = isMilo && createSession().respond('I think my mother is afraid of me', { hour: 12, minute: 0, weather: null })

// What can be looked at: Mi-Lo's turns, or every answer of the cat, the clock or the book, with the message before it.
const entries = computed(() => {
  if (isMilo) return doc.turns
  const lines = game.lines[who] ?? []
  return lines.flatMap((l, i) => (l.thought ? [{ ...l, input: lines[i - 1]?.me ? lines[i - 1].text : null }] : []))
})
const chosen = ref(isMilo ? doc.openTrace ?? latest.value?.id : entries.value.at(-1)?.id)
const index = computed(() => entries.value.findIndex((e) => e.id === chosen.value))
const entry = computed(() => entries.value[index.value] ?? null)
// What you wrote or did before the answer. A book has it in the text of each step.
const DID = { cat: 'You put something in front of him.', clock: 'You did not say anything. You used your hands.', milo: 'You did not say anything.' }
const asked = computed(() => (!entry.value || who === 'book' ? null : entry.value.input === null ? DID[who] : `You wrote: “${entry.value.input}”`))
const whole = who === 'book' || who === 'you' // these show everything at once, and have no messages to choose from
const patient = who === 'you' && portrait(game.said)
const reporting = ref(false)

// Mi-Lo can be asked the same thing again with some of the words taken out.
const words = computed(() => (isMilo && entry.value?.input != null && entry.value.source !== 'crisis' ? entry.value.clauses.flatMap((c, i) => c.map((w, j) => ({ ...w, at: `${i}:${j}` }))) : []))
const out = ref(new Set())
const changed = computed(() => {
  if (!out.value.size) return null
  const input = entry.value.clauses.map((c, i) => c.filter((_, j) => !out.value.has(`${i}:${j}`)).map((w) => w.text).join(' ')).filter(Boolean).join('. ')
  return input && replay(entry.value.id, input)
})
function toggle(at) {
  const next = new Set(out.value)
  if (!next.delete(at) && next.size < words.value.length - 1) next.add(at)
  out.value = next
}

const state = computed(() => ({
  entry: entry.value, entries: entries.value, book: game.book, portrait: patient,
  trace: changed.value || entry.value || example, missing: isMilo && entry.value ? missingAt(entry.value.id) : null,
}))
const steps = computed(() => inside.steps(state.value))
const at = ref(who === 'book' ? steps.value.length - 1 : 0)
const step = computed(() => steps.value[Math.min(at.value, steps.value.length - 1)])
const note = ref('') // what a clicked place has to say
const title = computed(() => ({ milo: 'Inside Mi-Lo', cat: 'Inside the cat', clock: 'Inside the clock', blot: 'Inside the picture', you: 'Inside you', book: `Inside “${TITLE[game.book]?.short ?? TITLE[game.book]?.title}”` })[who])

function go(i) {
  note.value = ''
  at.value = Math.min(steps.value.length - 1, Math.max(0, i))
}
function choose(i) {
  chosen.value = entries.value[i].id
  out.value = new Set()
  pos = 0
  go(0)
}
watch(() => steps.value.length, (n) => { if (at.value >= n) at.value = n - 1 })
const leave = () => { doc.inside = null }

// ---- The drawing ----

const canvas = ref(null)
const dialog = ref(null)
const panel = ref(null)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let pos = who === 'book' ? at.value - 1 : 0 // where the camera is, in steps
let spots = []
let unit = 1
let time = 0
let last = 0
let frame
function draw(ms) {
  frame = requestAnimationFrame(draw)
  const el = canvas.value
  const { clientWidth, clientHeight } = el.parentElement
  const still = reduced.matches
  if (!clientWidth || (still && ms - last < 100)) return
  const dt = Math.min(0.1, (ms - last) / 1000)
  last = ms
  if (!still) time += dt
  // Never faster than one step in half a second, so that the way there can be followed.
  const goal = Math.min(at.value, steps.value.length - 1)
  const by = (goal - pos) * (1 - Math.exp(-dt * 5))
  pos = still || Math.abs(goal - pos) < 0.002 ? goal : pos + Math.sign(by) * Math.min(Math.abs(by), dt * Math.max(2.2, Math.abs(goal - pos) * 2))

  const dpr = Math.min(2, devicePixelRatio)
  const [w, h] = [Math.round(clientWidth * dpr), Math.round(clientHeight * dpr)]
  if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h })
  const scale = Math.min(h / 200, w / 150)
  unit = scale / dpr
  const ctx = el.getContext('2d')
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.lineJoin = 'round'
  spots = inside.draw(createKit(ctx), w / scale, h / scale, time, { ...state.value, steps: steps.value, pos })
}

const pointing = ref(false)
function spotAt(e) {
  const box = canvas.value.getBoundingClientRect()
  const [x, y] = [(e.clientX - box.left) / unit, (e.clientY - box.top) / unit]
  return spots.find((s) => x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h)
}
function onMove(e) {
  const spot = spotAt(e)
  pointing.value = Boolean(spot && (spot.note || spot.step !== at.value))
}
function onClick(e) {
  const spot = spotAt(e)
  if (spot?.note) note.value = spot.note
  else if (spot) go(spot.step)
}
function onKey(e) {
  if (dialog.value?.open || reporting.value || e.target.closest?.('input')) return
  if (e.key === 'ArrowRight') go(at.value + 1)
  else if (e.key === 'ArrowLeft') go(at.value - 1)
  else if (e.key === 'Escape') leave()
}
onMounted(() => {
  frame = requestAnimationFrame(draw)
  addEventListener('keydown', onKey)
  panel.value.focus({ preventScroll: true })
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  removeEventListener('keydown', onKey)
})
</script>

<template>
  <main class="relative grid h-[calc(100dvh-var(--header))] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto]">
    <div class="relative min-h-0 overflow-hidden">
      <canvas
        ref="canvas" class="absolute inset-0 block size-full" :class="{ 'cursor-pointer': pointing }" role="img" :aria-label="`${title}. The text below says what can be seen.`"
        @click="onClick" @pointermove="onMove" @pointerleave="pointing = false"
      />
      <div class="absolute top-3 right-3 flex gap-2">
        <button v-if="isMilo" class="btn" @click="dialog.showModal()">The rule book</button>
        <button v-if="who === 'you'" class="btn" @click="reporting = true">Your report</button>
        <button class="btn" @click="leave">Step back</button>
      </div>
    </div>

    <section ref="panel" class="panel flex flex-col border-t-2 bg-white outline-none" :class="who" :aria-label="title" tabindex="-1">
      <div class="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-4 py-3 sm:px-6">
        <div class="flex shrink-0 items-center gap-2">
          <div v-if="!whole && entries.length > 1" class="flex items-center gap-1 text-sm" role="group" aria-label="Messages">
            <button class="small" :disabled="!index" aria-label="Earlier message" @click="choose(index - 1)">‹</button>
            <span class="px-1 tabular-nums"><span class="max-sm:sr-only">Message </span>{{ index + 1 }}/{{ entries.length }}</span>
            <button class="small" :disabled="index === entries.length - 1" aria-label="Later message" @click="choose(index + 1)">›</button>
          </div>
          <span v-else class="text-sm font-medium max-sm:sr-only">{{ title }}</span>
          <div v-if="steps.length > 1" class="ml-auto flex gap-2">
            <button class="small" :disabled="!at" @click="go(at - 1)">Back</button>
            <button class="small" :disabled="at >= steps.length - 1" @click="go(at + 1)">Next</button>
          </div>
        </div>

        <div class="mt-3 min-h-0 flex-1 overflow-y-auto" tabindex="0">
          <p v-if="isMilo && !entry" class="mb-1 text-sm">This is an example. Send Mi-Lo a message, and you can follow it through here.</p>
          <p v-if="asked" class="mb-2 w-fit max-w-full border-2 px-2.5 py-1 leading-snug [overflow-wrap:anywhere]">{{ asked }}</p>
          <div aria-live="polite">
            <template v-if="note"><p class="text-lg leading-snug">{{ note }}</p></template>
            <template v-else>
              <h2 class="heading">{{ step.title }}</h2>
              <p class="mt-1 max-w-[70ch] leading-snug">{{ step.text }}</p>
              <p v-if="step.said" class="said mt-2 max-w-[70ch] leading-snug">{{ step.said }}</p>
            </template>
          </div>

          <div v-if="words.length > 1" class="mt-3">
            <p class="text-sm font-medium">Take words out, and see what changes:</p>
            <div class="mt-1.5 flex flex-wrap gap-1.5">
              <button
                v-for="w in words" :key="w.at" class="rounded-[5px] border-2 px-1.5 font-mono text-sm" :aria-pressed="out.has(w.at)"
                :class="out.has(w.at) ? 'border-dashed bg-white line-through' : w.key ? 'bg-red text-white' : w.pronoun ? 'bg-blue text-white' : 'bg-white'" @click="toggle(w.at)"
              >{{ w.text }}</button>
            </div>
            <dl v-if="changed" class="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
              <div><dt class="text-sm">Mi-Lo said</dt><dd>{{ entry.reply }}</dd></div>
              <div><dt class="text-sm">Without these words</dt><dd class="font-semibold">{{ changed.reply }}</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </section>

    <TheReport v-if="reporting" @close="reporting = false" />
    <dialog v-if="isMilo" ref="dialog" class="m-auto max-h-[90dvh] w-[min(72rem,94vw)] bg-transparent p-1.5 backdrop:bg-white/80" aria-label="The rule book">
      <div class="flex justify-end"><button class="btn" @click="dialog.close()">Close</button></div>
      <RuleBrowser :highlight="entry ? state.trace.rule?.key : null" />
    </dialog>
  </main>
</template>

<style scoped>
/* Always the same height, so that the scene above does not jump. */
.panel { height: 17rem; }
.heading { font-size: 1.25rem; font-weight: 650; line-height: 1.2; }
.said { font-weight: 600; }
.small { border: 2px solid; border-radius: 6px; padding: 0.1rem 0.7rem; font-weight: 500; font-size: 0.9375rem; }
.small:disabled { opacity: 0.35; }
.small:not(:disabled):hover { background: #000; color: #fff; }

.milo .heading { font-family: var(--font-pixel); font-weight: 400; font-size: 1.75rem; line-height: 1; }
.cat { filter: invert(1); }
.cat .said { font-size: 1.375rem; letter-spacing: -0.01em; line-height: 1.2; }
.clock { font-family: var(--font-mono); }
.clock .heading { font-size: 1.125rem; }
.clock .small { border-radius: 0; }
.book { font-family: var(--font-serif); font-size: 1.25rem; }
.book .heading { font-size: 1.625rem; font-style: italic; font-weight: 500; }
.book .said { font-weight: 400; font-style: italic; }
.book .small { border-width: 1px; border-radius: 0; }
</style>
