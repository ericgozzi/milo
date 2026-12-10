<script setup>
import { computed } from 'vue'
import MessageComposer from './MessageComposer.vue'
import { doc } from '../doc.js'
import { game } from '../game.js'
import { useEnd } from '../scroll.js'

// One sheet of paper with a fold in the middle: you are on the left half, and the picture is on the right.
const lines = computed(() => game.lines.blot)
const done = (l) => doc.printing?.id !== l.id
const last = computed(() => lines.value.findLast((l) => !l.me))
const roll = useEnd(() => [lines.value.length, doc.printing?.text])
</script>

<template>
  <section class="mx-auto flex h-full max-w-4xl flex-col border-2 bg-white" aria-label="The picture">
    <div ref="roll" class="sheet min-h-0 flex-1 overflow-y-auto" tabindex="0">
      <div class="flex min-h-full flex-col justify-end py-5">
        <div v-for="l in lines" :key="l.id" class="grid grid-cols-2 [overflow-wrap:anywhere]">
          <p v-if="l.me" class="px-4 pt-3 text-right text-lg leading-snug sm:px-8"><span class="sr-only">You: </span>{{ l.text }}</p>
          <div v-else class="col-start-2 px-4 pb-4 sm:px-8">
            <p class="text-xl leading-snug font-semibold" :aria-hidden="!done(l)">{{ done(l) ? l.text : doc.printing.text }}</p>
            <p v-if="l.note" class="mt-1" :class="{ invisible: !done(l) }">{{ l.note }}</p>
          </div>
        </div>
      </div>
    </div>
    <p class="sr-only" aria-live="polite">{{ last && done(last) ? [last.text, last.note].filter(Boolean).join(' ') : '' }}</p>
    <MessageComposer />
  </section>
</template>

<style scoped>
.sheet { background: linear-gradient(#000 60%, transparent 0) center / 2px 14px repeat-y; scrollbar-gutter: stable both-edges; }
</style>
