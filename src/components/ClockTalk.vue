<script setup>
import { computed } from 'vue'
import MessageComposer from './MessageComposer.vue'
import { doc } from '../doc.js'
import { game } from '../game.js'
import { useEnd } from '../scroll.js'

// A log in which every line carries its exact time. The clock would not have it any other way.
const lines = computed(() => game.lines.clock)
const done = (l) => doc.printing?.id !== l.id
const last = computed(() => lines.value.findLast((l) => !l.me))
const roll = useEnd(() => [lines.value.length, doc.printing?.text])
</script>

<template>
  <section class="mx-auto flex h-full max-w-4xl flex-col border-y-4 bg-white font-mono" aria-label="The clock">
    <div ref="roll" class="min-h-0 flex-1 overflow-y-auto" tabindex="0">
      <div v-for="l in lines" :key="l.id" class="grid grid-cols-[5.25rem_minmax(0,1fr)] border-b sm:grid-cols-[9rem_minmax(0,1fr)]">
        <time class="border-r px-2 py-3 text-sm tabular-nums sm:px-5 sm:text-xl" :class="{ 'bg-black text-white': !l.me }">{{ l.at }}</time>
        <div class="px-3 py-3 [overflow-wrap:anywhere] sm:px-5" :class="l.me ? 'text-right' : 'text-lg font-semibold'">
          <p :aria-hidden="!done(l)"><span v-if="l.me" class="sr-only">You: </span>{{ done(l) ? l.text : doc.printing.text }}</p>
          <p v-if="l.note" class="mt-1 font-sans text-base font-normal" :class="{ invisible: !done(l) }">{{ l.note }}</p>
        </div>
      </div>
    </div>
    <p class="sr-only" aria-live="polite">{{ last && done(last) ? [last.text, last.note].filter(Boolean).join(' ') : '' }}</p>
    <MessageComposer />
  </section>
</template>
