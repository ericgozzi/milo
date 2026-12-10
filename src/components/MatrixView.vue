<script setup>
import { computed } from 'vue'
import RuleBrowser from './RuleBrowser.vue'
import { createSession } from '../engine/engine.js'
import { doc, latest } from '../doc.js'

// Before the first message, the matrix explains itself with a worked example.
const example = createSession().respond('I think my mother is afraid of me', { hour: 12, minute: 0, weather: null })

const t = computed(() => doc.turns.find((x) => x.id === doc.openTrace) ?? latest.value ?? example)
const isExample = computed(() => t.value === example)
const words = computed(() => t.value.clauses.flat())
const chosen = computed(() => words.value.find((w) => w.chosen))
const pattern = computed(() => t.value.rule?.pattern?.split(' ') ?? [])
const reflected = computed(() => t.value.rule?.parts.filter((p) => p.used) ?? [])
const swapped = computed(() => reflected.value.some((p) => p.words.some((w) => w.changed)))

const height = (rank) => `${1 + Math.sqrt(rank ?? 0) * 1.15}rem`
const sayParts = (p) => p.words.map((w) => w.from).join(' ') || 'nothing'
const meaning = { '*': 'anything', '+': 'something' }

const because = computed(() => {
  const { source, outside, misses } = t.value
  if (source === 'crisis') return 'A safety phrase was found, so every other rule was skipped.'
  if (source === 'rule') return `“${chosen.value.text}” (rank ${chosen.value.rank}) was the highest-ranked word with a pattern that fits.`
  if (outside?.cause === 'keyword') return `“${chosen.value.text}” opens the outside line whenever a weather reading is available.`
  const none = 'No pattern fits this sentence.'
  if (outside) return `${none} It is miss ${misses.count} of ${misses.every}, so the outside line opens.`
  if (source === 'memory') return `${none} The oldest phrase in memory is used instead.`
  return `${none} Memory is empty too, so a stock phrase is used.`
})
</script>

<template>
  <main>
    <nav v-if="doc.turns.length" class="flex overflow-x-auto border-b font-mono text-sm" aria-label="Messages">
      <button
        v-for="x in doc.turns" :key="x.id" class="border-r px-4 py-3" :aria-current="x === t ? 'true' : undefined"
        :class="x === t ? 'bg-black text-white' : 'hover:bg-black hover:text-white'" @click="doc.openTrace = x.id"
      >{{ String(x.id).padStart(3, '0') }}</button>
    </nav>
    <p v-else class="border-b p-4 lg:px-6">This is an example. Send Milo a message and its answer will be taken apart here.</p>

    <div class="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div class="lg:border-r">
        <section class="border-b p-4 lg:p-6">
          <h2 class="text-xl font-bold">1. Rank the words</h2>
          <p class="mt-1 max-w-[60ch]">Taller means more important. <b class="text-red">Red</b> words are keywords, <b class="text-blue">blue</b> words are pronouns.</p>
          <div class="mt-8 flex flex-wrap items-end gap-x-1 gap-y-6">
            <div v-for="(w, i) in words" :key="i" class="min-w-10 text-center">
              <span v-if="w.key" class="font-mono text-sm" :class="{ 'font-semibold': w.chosen }">{{ w.rank }}</span>
              <div
                class="border-2" :style="{ height: height(w.rank) }"
                :class="w.key ? (w.chosen ? 'border-black bg-red' : 'border-red bg-red') : w.pronoun ? 'border-blue bg-blue' : 'border-black bg-white'"
              />
              <div v-if="w.key && w.pronoun" class="mt-1 h-2 bg-blue" />
              <span class="mt-1 block px-1 font-mono text-lg" :class="{ 'bg-black text-white': w.chosen }">{{ w.text }}</span>
            </div>
            <p v-if="!words.length">There are no words in this message.</p>
          </div>
        </section>

        <section class="border-b p-4 lg:p-6">
          <h2 class="text-xl font-bold">2. Fit a pattern</h2>
          <p class="mt-1 max-w-[60ch]">{{ because }}</p>
          <div v-if="pattern.length" class="mt-6 flex flex-wrap gap-y-3 font-mono">
            <div v-for="(p, i) in t.rule.parts" :key="i" class="-ml-px min-w-16 border first:ml-0" :class="p.used && 'bg-red text-white'">
              <div class="flex justify-between gap-4 border-b px-2 py-1 text-sm" :class="p.used && 'border-white'">
                <span>{{ p.n }}</span><span>{{ meaning[pattern[i]] ?? pattern[i] }}</span>
              </div>
              <div class="px-2 py-3 text-lg" :class="{ 'opacity-60': !p.words.length }">{{ sayParts(p) }}</div>
            </div>
          </div>
          <details v-if="t.attempts.length" class="mt-6 text-sm">
            <summary class="w-fit underline underline-offset-4">Patterns tried: {{ t.attempts.length }}</summary>
            <ol class="mt-3 font-mono">
              <li v-for="(a, i) in t.attempts" :key="i" class="grid grid-cols-[6rem_minmax(0,1fr)_auto] gap-4 border-t py-1" :class="{ 'font-semibold': a.matched }">
                <span>{{ a.key }}</span><span>{{ a.pattern }}</span><span>{{ a.matched ? 'fits' : 'no' }}</span>
              </li>
            </ol>
          </details>
        </section>

        <section class="border-b bg-blue p-4 text-white lg:p-6">
          <h2 class="text-xl font-bold">3. Turn the pronouns around</h2>
          <p v-if="!reflected.length" class="mt-1">None of your words are repeated in this answer.</p>
          <p v-else-if="!swapped" class="mt-1">Your words are repeated without changes.</p>
          <div v-if="reflected.length" class="mt-6 flex flex-wrap gap-x-8 gap-y-6 font-mono text-lg">
            <div v-for="p in reflected" :key="p.n" class="flex flex-wrap gap-x-1">
              <div v-for="(w, i) in p.words" :key="i" class="flex flex-col items-center" :class="{ 'opacity-75': !w.changed }">
                <span class="px-2 py-1" :class="w.changed && 'border border-white'">{{ w.from }}</span>
                <span class="bg-white" :class="w.changed ? 'h-10 w-1' : 'h-10 w-px'" />
                <span class="px-2 py-1" :class="w.changed && 'bg-white font-semibold text-blue'">{{ w.to }}</span>
              </div>
            </div>
          </div>
        </section>

        <section class="border-b bg-red p-4 text-white lg:p-6">
          <h2 class="text-xl font-bold">4. Build the answer</h2>
          <p v-if="t.rule" class="mt-1">
            Template {{ t.rule.index + 1 }} of {{ t.rule.total }}<template v-if="t.rule.total > 1">. The next time this pattern fits, the next template is used</template>.
          </p>
          <p class="mt-6 text-3xl leading-tight font-bold tracking-tight text-balance break-words lg:text-5xl" :class="{ 'lg:text-3xl': t.source === 'crisis' }">
            <template v-if="t.rule"><span v-for="(p, i) in t.rule.pieces" :key="i" :class="p.n && 'bg-white box-decoration-clone px-[0.15em] text-red'">{{ p.text }}</span></template>
            <template v-else>{{ t.reply }}</template>
          </p>
        </section>
      </div>

      <div class="flex flex-col">
        <section class="flex-1 border-b bg-yellow p-4 lg:p-6">
          <h2 class="text-xl font-bold">Memory</h2>
          <p class="mt-1">Whatever follows “my” is kept, and used when nothing else fits. Oldest first.</p>
          <p v-if="t.memory.recalled" class="mt-6">Recalled: <b>your {{ t.memory.recalled }}</b></p>
          <ol class="mt-6 border-t font-mono">
            <li v-for="(m, i) in t.memory.stack" :key="m" class="flex justify-between gap-4 border-b py-2">
              <span class="break-words">{{ i + 1 }} your {{ m }}</span>
              <b v-if="m === t.memory.stored" class="shrink-0">new</b>
            </li>
            <li v-if="!t.memory.stack.length" class="border-b py-2">Empty</li>
          </ol>
        </section>

        <section class="flex-1 border-b bg-green p-4 text-white lg:p-6">
          <h2 class="text-xl font-bold">Outside line</h2>
          <p class="mt-1">Every {{ t.misses.every === 3 ? 'third' : `${t.misses.every}th` }} message that fits no pattern lets the real world in.</p>
          <div class="mt-6 flex gap-2" role="img" :aria-label="`${t.misses.count} of ${t.misses.every} misses`">
            <span v-for="i in t.misses.every" :key="i" class="size-12 border-2 border-white" :class="i <= t.misses.count && 'bg-white'" />
          </div>
          <p class="mt-2 font-mono">{{ t.misses.count }} of {{ t.misses.every }} misses</p>
          <dl v-if="t.outside" class="mt-6 border-t border-white">
            <div class="border-b border-white py-2"><dt class="text-sm">Reading</dt><dd class="font-mono">{{ t.outside.wire }}</dd></div>
            <div class="border-b border-white py-2"><dt class="text-sm">Condition met</dt><dd class="font-mono">{{ t.outside.when }}</dd></div>
          </dl>
        </section>
      </div>
    </div>

    <RuleBrowser :highlight="isExample ? null : t.rule?.key" />
  </main>
</template>
