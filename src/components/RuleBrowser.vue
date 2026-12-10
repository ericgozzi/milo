<script setup>
import { computed, ref } from 'vue'
import AppWindow from './AppWindow.vue'
import { CLOCK_TRIGGERS, CRISIS, EVENTS, GROUPS, KEYWORDS, REFLECTIONS, WEATHER_TRIGGERS } from '../engine/script.js'

defineProps({ highlight: String })

const SECTIONS = [
  { id: 'keywords', name: 'Keywords', on: 'bg-black text-white' },
  { id: 'pronouns', name: 'Pronouns', on: 'bg-black text-white' },
  { id: 'outside', name: 'Outside line', on: 'bg-black text-white' },
  { id: 'safety', name: 'Safety', on: 'bg-black text-white' },
]
const section = ref('keywords')
const query = ref('')

const keywords = computed(() => {
  const q = query.value.trim().toLowerCase()
  return KEYWORDS.filter((k) => !q || k.words.some((w) => w.startsWith(q)))
})
// “@family” in a pattern is spelled out on hover.
const title = (pattern) => [...pattern.matchAll(/@(\w+)/g)].map(([g, name]) => `${g}: ${GROUPS[name].join(', ')}`).join('\n') || undefined
</script>

<template>
  <AppWindow title="The rule book" class="mt-3">
    <div class="flex p-4 lg:px-6">
      <label class="flex items-center gap-3" :class="{ invisible: section !== 'keywords' }">
        Find a word
        <input v-model="query" type="search" class="w-44 rounded-[5px] border-2 px-2 py-1" />
      </label>
    </div>
    <div class="flex overflow-x-auto border-y-2">
      <button
        v-for="s in SECTIONS" :key="s.id" class="shrink-0 border-r-2 px-4 py-2 font-medium lg:px-6" :class="section === s.id ? s.on : 'hover:bg-black hover:text-white'"
        :aria-pressed="section === s.id" @click="section = s.id"
      >{{ s.name }}</button>
    </div>

    <p v-if="section === 'keywords'" class="max-w-[75ch] p-4 lg:px-6">
      In a pattern, <code>*</code> is any words or none, <code>+</code> is at least one word, and <code>@family</code> is any word from that group.
      In an answer, <code>{3}</code> is replaced by the third part of the pattern, with its pronouns turned around. <code>{who}</code> is the last person you mentioned, and <code>{topic}</code> is what the last answer was about. Rules that need one of them are skipped while it is unknown.
    </p>
    <div class="overflow-x-auto" :class="{ 'border-t': section === 'keywords' }">
      <table v-if="section === 'keywords'" class="w-full min-w-[46rem] text-left align-top">
        <thead><tr class="border-b"><th class="w-20">Rank</th><th class="w-1/4">Words</th><th class="w-1/4">Pattern</th><th>Answers, in rotation</th></tr></thead>
        <tbody v-for="k in keywords" :key="k.key" :class="{ 'shadow-[inset_8px_0_0_#000]': k.key === highlight }">
          <tr v-for="(r, i) in k.rules" :key="r.pattern + r.needs" :class="i === k.rules.length - 1 ? 'border-b' : 'border-b border-black/20'">
            <td v-if="!i" :rowspan="k.rules.length" class="border-b text-2xl font-bold">{{ k.rank }}</td>
            <td v-if="!i" :rowspan="k.rules.length" class="border-b">{{ k.words.join(', ') }}</td>
            <td class="pattern font-mono text-sm" :title="title(r.pattern)">{{ r.pattern }}</td>
            <td><p v-for="a in r.templates" :key="a">{{ a }}</p></td>
          </tr>
        </tbody>
        <tbody v-if="!keywords.length"><tr><td colspan="4">Mi-Lo does not know this word.</td></tr></tbody>
      </table>

      <table v-else-if="section === 'pronouns'" class="w-full text-left">
        <thead><tr class="border-b"><th class="w-1/4">You say</th><th class="w-1/4">Mi-Lo says</th><th>When</th></tr></thead>
        <tbody>
          <tr v-for="r in REFLECTIONS" :key="r.from + r.to" class="border-b">
            <td class="font-mono">{{ r.from }}</td><td class="font-mono font-semibold">{{ r.to }}</td><td>{{ r.when ?? 'Always' }}</td>
          </tr>
        </tbody>
      </table>

      <template v-else-if="section === 'outside'">
        <table v-for="g in [{ name: 'Weather, when a city is set', list: WEATHER_TRIGGERS }, { name: 'Clock, when no city is set', list: CLOCK_TRIGGERS }, { name: 'Other events, taking turns', list: EVENTS }]" :key="g.name" class="w-full text-left">
          <thead><tr class="border-b"><th class="w-1/3">{{ g.name }}</th><th>Lines, in rotation</th></tr></thead>
          <tbody>
            <tr v-for="r in g.list" :key="r.id" class="border-b"><td>{{ r.when }}</td><td><p v-for="l in r.lines" :key="l">{{ l }}</p></td></tr>
          </tbody>
        </table>
        <p class="p-4 lg:px-6">Conditions are checked from top to bottom. For the weather and the clock, the first one that is true wins.</p>
      </template>

      <div v-else class="max-w-[65ch] p-4 lg:p-6">
        <p>These phrases are checked before everything else. If one is found, Mi-Lo drops the act, points to real help, remembers nothing from that message, and keeps the outside line closed for the rest of the session.</p>
        <ul class="mt-6 border-t"><li v-for="p in CRISIS.phrases" :key="p.label" class="border-b py-2">{{ p.label }}</li></ul>
        <p class="mt-6">This is a simple phrase list. It will miss things, and it is no substitute for a person.</p>
      </div>
    </div>
  </AppWindow>
</template>

<style scoped>
th, td { padding: 0.75rem 1rem; vertical-align: top; }
@media (min-width: 64rem) { th:first-child, td:first-child:not(.pattern) { padding-left: 1.5rem; } }
</style>
