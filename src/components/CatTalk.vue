<script setup>
import { computed } from 'vue'
import MessageComposer from './MessageComposer.vue'
import { doc } from '../doc.js'
import { game } from '../game.js'
import { useEnd } from '../scroll.js'

// The cat's side of the window: black, without bubbles, and he has the bigger letters.
const lines = computed(() => game.lines.cat)
const done = (l) => doc.printing?.id !== l.id
const last = computed(() => lines.value.findLast((l) => !l.me))
const roll = useEnd(() => [lines.value.length, doc.printing?.text])
</script>

<template>
  <section class="mx-auto flex h-full max-w-4xl flex-col overflow-hidden rounded-[28px] bg-white invert" aria-label="The cat">
    <div ref="roll" class="min-h-0 flex-1 overflow-y-auto px-5 sm:px-10" tabindex="0">
      <div class="flex min-h-full flex-col justify-end py-6">
        <template v-for="(l, i) in lines" :key="l.id">
          <p v-if="l.me" class="my-5 max-w-[75%] self-end border-r-2 pr-4 text-right whitespace-pre-line [overflow-wrap:anywhere]"><span class="sr-only">You: </span>{{ l.text }}</p>
          <div v-else :class="{ 'mt-8': i && !lines[i - 1].me }" class="max-w-[32ch] text-2xl leading-tight font-semibold tracking-tight sm:text-[2rem]">
            <p :aria-hidden="!done(l)">{{ done(l) ? l.text : doc.printing.text }}</p>
            <p v-if="l.note" class="mt-3 text-base font-normal tracking-normal" :class="{ invisible: !done(l) }">{{ l.note }}</p>
          </div>
        </template>
      </div>
    </div>
    <p class="sr-only" aria-live="polite">{{ last && done(last) ? [last.text, last.note].filter(Boolean).join(' ') : '' }}</p>
    <MessageComposer />
  </section>
</template>
