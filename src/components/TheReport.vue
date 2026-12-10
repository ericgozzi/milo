<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { doc } from '../doc.js'
import { portrait, report } from '../engine/you.js'
import { game } from '../game.js'
import { drawReport, PAGE, STAMP } from '../scene/report.js'
import { calm } from '../dive.js'
import { play } from '../sound.js'

const emit = defineEmits(['close'])
const dialog = ref(null)
const canvas = ref(null)
const redact = ref(false)
const patient = portrait(game.said)
const sections = report(patient)
const text = sections.map(([title, lines]) => `${title}. ${lines.join(' ')}`).join(' ').replace(/[⟦⟧]/g, '')

// Mi-Lo prints the report row by row. Then the witness signs, and the sheet comes closer.
const printing = ref(!calm())
const signing = ref(false)
const out = ref(0) // how much of the sheet has left the machine
const ROWS = 34
const ROW_MS = 105
const SIGN_MS = 1250
const HIT = 0.42 // the moment in SIGN_MS when the paw is on the paper
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let gone = false
async function print() {
  await wait(250)
  for (let i = 1; i <= ROWS; i++) {
    if (!printing.value) return
    out.value = i / ROWS
    play('row')
    await wait(i % 9 ? ROW_MS : ROW_MS * 2.2)
  }
  await wait(250)
  if (!printing.value) return
  signing.value = true
  await wait(SIGN_MS * HIT)
  if (!printing.value) return
  play('stamp')
  draw(true)
  await wait(SIGN_MS * (1 - HIT) + 250)
  finish()
}
async function finish() {
  if (!printing.value || gone) return
  const before = out.value === 1 && canvas.value.getBoundingClientRect()
  printing.value = signing.value = false
  await nextTick()
  draw()
  if (!before) return
  const after = canvas.value.getBoundingClientRect()
  canvas.value.animate([{ transformOrigin: '0 0', transform: `translate(${before.x - after.x}px, ${before.y - after.y}px) scale(${before.width / after.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 650, easing: 'cubic-bezier(0.3, 0.9, 0.3, 1)' })
}
onBeforeUnmount(() => { gone = true; printing.value = false })

async function draw(signed = false) {
  // A canvas does not wait for its fonts. Without the signature's, the report is still good.
  await Promise.allSettled(["74px 'EB Garamond Variable'", "24px 'Geist Mono Variable'", "24px 'Geist Variable'"].map((f) => document.fonts.load(f)))
  drawReport(canvas.value.getContext('2d'), sections, {
    sight: patient.sights.at(-1), redact: redact.value, example: doc.demo, stamped: !printing.value || signed === true, date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
  })
}
const toBlob = () => new Promise((resolve) => canvas.value.toBlob(resolve, 'image/png'))
async function save() {
  const url = URL.createObjectURL(await toBlob())
  Object.assign(document.createElement('a'), { href: url, download: doc.demo ? 'mi-lo-report-example.png' : 'mi-lo-report.png' }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

onMounted(async () => {
  dialog.value.showModal()
  await nextTick()
  await draw()
  if (printing.value) print()
})
watch(redact, () => draw())
</script>

<template>
  <dialog ref="dialog" class="m-auto bg-transparent" :class="printing ? 'h-dvh max-h-none w-screen max-w-none overflow-hidden backdrop:bg-white' : 'max-h-[94dvh] w-[min(46rem,94vw)] p-1.5 backdrop:bg-white/80'" aria-label="Your report" @close="emit('close')">
    <div v-if="!printing" class="sticky top-0 z-10 mb-3 window flex flex-wrap items-center gap-x-5 gap-y-2 p-3">
      <label class="flex items-center gap-2 font-medium"><input v-model="redact" type="checkbox" class="size-4 accent-black" />{{ doc.demo ? 'Black out her own words' : 'Black out my own words' }}</label>
      <div class="ml-auto flex gap-3">
        <button class="btn" @click="save">Save as image</button>
        <button class="btn" @click="dialog.close()">Close</button>
      </div>
      <p v-if="doc.demo" class="w-full text-sm">This is an example. Nora is invented. Yours is made in the same way, from what you say.</p>
      <p v-else class="w-full text-sm">It is made in your browser and stays there, unless you save it. Without the black bars, anybody who gets the image can read what you wrote.</p>
    </div>
    <div :class="{ press: printing }" :style="{ '--out': out, '--x': STAMP.x / PAGE.w, '--y': STAMP.y / PAGE.h, '--sign': `${SIGN_MS}ms` }">
      <div :class="{ sheet: printing }">
        <canvas ref="canvas" :width="PAGE.w" :height="PAGE.h" class="block w-full border-2" role="img" :aria-label="text" />
        <svg v-if="signing" class="arm" viewBox="0 0 100 400" aria-hidden="true"><path d="M22 400V60C22 10 78 10 78 60V400Z" /><path class="toes" d="M36 34v18M50 28v20M64 34v18" /></svg>
      </div>
      <div v-if="printing" class="slot" :class="{ away: signing }" aria-hidden="true">
        <i v-for="(colour, i) in ['bg-red', 'bg-yellow', 'bg-blue']" :key="colour" class="size-5 rounded-full border-2" :class="Math.round(out * ROWS) % 3 === i ? colour : 'bg-white'" />
        <b class="text-xl">Mi-Lo</b>
      </div>
      <button v-if="printing" class="btn fixed top-3 right-3" @click="finish">Skip</button>
    </div>
  </dialog>
</template>

<style scoped>
/* The sheet comes up out of the machine at the bottom of the screen. */
.press { --tall: min(calc(100dvh - 6rem), calc(92vw * 1.4145)); position: relative; height: 100dvh; overflow: hidden; }
.sheet { position: absolute; bottom: 4rem; left: 50%; width: calc(var(--tall) / 1.4145); transform: translate(-50%, calc((1 - var(--out)) * (100% + 1rem))); }
.slot { position: absolute; inset: auto 0 0; margin: auto; display: flex; align-items: center; gap: 0.6rem; width: min(calc(var(--tall) / 1.4145 + 7rem), 100vw); height: 4.5rem; padding: 0 1.5rem; background: #fff; border: 3px solid #000; border-top-width: 14px; border-radius: 14px 14px 0 0; transition: translate 400ms ease-in; }
.slot.away { translate: 0 110%; }
/* The witness: an arm from below, one firm paw, and gone */
.arm { position: absolute; left: calc(var(--x) * 100%); top: calc(var(--y) * 100%); width: 13%; translate: -50% -8%; animation: sign var(--sign) both; }
.toes { fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; }
@keyframes sign {
  0% { transform: translateY(130%) rotate(8deg); }
  30% { transform: translateY(-9%) rotate(4deg) scale(1.12); }
  42%, 55% { transform: none; }
  100% { transform: translateY(130%) rotate(8deg); }
}
</style>
