<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { doc } from '../doc.js'
import { portrait, report } from '../engine/you.js'
import { game } from '../game.js'
import { drawReport, PAGE } from '../scene/report.js'

const emit = defineEmits(['close'])
const dialog = ref(null)
const canvas = ref(null)
const redact = ref(false)
const patient = portrait(game.said)
const sections = report(patient)
const text = sections.map(([title, lines]) => `${title}. ${lines.join(' ')}`).join(' ').replace(/[⟦⟧]/g, '')

async function draw() {
  // A canvas does not wait for its fonts. Without the signature's, the report is still good.
  await Promise.allSettled(["74px 'EB Garamond Variable'", "24px 'Geist Mono Variable'", "24px 'Geist Variable'"].map((f) => document.fonts.load(f)))
  drawReport(canvas.value.getContext('2d'), sections, {
    sight: patient.sights.at(-1), redact: redact.value, example: doc.demo, date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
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
  draw()
})
watch(redact, draw)
</script>

<template>
  <dialog ref="dialog" class="m-auto max-h-[94dvh] w-[min(46rem,94vw)] bg-transparent p-1.5 backdrop:bg-white/80" aria-label="Your report" @close="emit('close')">
    <div class="sticky top-0 z-10 mb-3 window flex flex-wrap items-center gap-x-5 gap-y-2 p-3">
      <label class="flex items-center gap-2 font-medium"><input v-model="redact" type="checkbox" class="size-4 accent-black" />{{ doc.demo ? 'Black out her own words' : 'Black out my own words' }}</label>
      <div class="ml-auto flex gap-3">
        <button class="btn" @click="save">Save as image</button>
        <button class="btn" @click="dialog.close()">Close</button>
      </div>
      <p v-if="doc.demo" class="w-full text-sm">This is an example. Nora is invented. Yours is made in the same way, from what you say.</p>
      <p v-else class="w-full text-sm">It is made in your browser and stays there, unless you save it. Without the black bars, anybody who gets the image can read what you wrote.</p>
    </div>
    <canvas ref="canvas" :width="PAGE.w" :height="PAGE.h" class="block w-full border-2" role="img" :aria-label="text" />
  </dialog>
</template>
