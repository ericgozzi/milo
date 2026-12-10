<script setup>
import { computed } from 'vue'
import MessageComposer from './MessageComposer.vue'
import { doc } from '../doc.js'
import { TITLE } from '../engine/library.js'
import { game } from '../game.js'
import { useEnd } from '../scroll.js'

// A printed page. The conversation is set like a dialogue in an old book, with the names in the margin.
const book = computed(() => TITLE[game.book])
const lines = computed(() => game.lines.book)
const done = (l) => doc.printing?.id !== l.id
const last = computed(() => lines.value.findLast((l) => !l.me))
const roll = useEnd(() => [lines.value.length, doc.printing?.text])
</script>

<template>
  <section class="page mx-auto flex h-full max-w-3xl flex-col border-2 bg-white font-serif" :aria-label="book.title">
    <header class="mx-5 flex items-baseline justify-between gap-4 border-b py-2 sm:mx-10">
      <h2 class="min-w-0 truncate text-lg italic">{{ book.title }}</h2>
    </header>
    <div ref="roll" class="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-10" tabindex="0">
      <div v-for="(l, i) in lines" :key="l.id" class="grid gap-x-6 pb-4 sm:grid-cols-[5rem_minmax(0,1fr)]">
        <p class="pt-[0.2em] text-lg [font-variant-caps:small-caps] sm:text-right">{{ l.me ? 'You' : 'The book' }}</p>
        <div class="max-w-[58ch] text-[1.375rem] leading-snug [overflow-wrap:anywhere]">
          <p :class="{ 'first-letter:float-left first-letter:mt-[0.06em] first-letter:mr-[0.08em] first-letter:text-[3.6rem] first-letter:leading-[0.78]': !i }" :aria-hidden="!done(l)">{{ done(l) ? l.text : doc.printing.text }}</p>
          <p v-if="l.note" class="mt-1 clear-both text-lg italic" :class="{ invisible: !done(l) }">{{ l.note }}</p>
        </div>
      </div>
    </div>
    <p class="sr-only" aria-live="polite">{{ last && done(last) ? [last.text, last.note].filter(Boolean).join(' ') : '' }}</p>
    <MessageComposer />
  </section>
</template>

<style scoped>
/* The pages underneath */
.page { box-shadow: 4px 4px 0 -1px #fff, 4px 4px 0 1px #000, 8px 8px 0 -1px #fff, 8px 8px 0 1px #000; }
</style>
