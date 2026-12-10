<script setup>
import { nextTick, ref, watch } from 'vue'
import TheMachine from './TheMachine.vue'
import { doc, latest, noteKey, showTrace, submit } from '../doc.js'

const roll = ref(null)
const num = (n) => String(n).padStart(3, '0')
const textOf = (t) => (doc.printing?.id === t.id ? doc.printing.text : t.reply)
const done = (t) => doc.printing?.id !== t.id

// The site mentioned in the safety reply should be a real link.
const HELP = 'findahelpline.com'

watch([() => doc.turns.length, () => doc.printing?.text], async () => {
  await nextTick()
  roll.value?.scrollTo(0, roll.value.scrollHeight)
})
</script>

<template>
  <main class="grid grid-rows-[auto_minmax(0,1fr)_auto] max-lg:h-[calc(100dvh-var(--header))] lg:h-[calc(100dvh-var(--header))] lg:min-h-[560px] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[minmax(0,1fr)_auto]">
    <section class="h-[34dvh] border-b p-2 lg:h-auto lg:min-h-0 lg:border-r lg:p-6" aria-label="The machine">
      <TheMachine />
    </section>

    <section ref="roll" class="min-h-0 overflow-y-auto border-b font-mono lg:row-span-2 lg:border-b-0" aria-label="Conversation">
      <p v-if="doc.quiet" class="sticky top-0 border-b-2 bg-white p-4 font-sans font-semibold">
        You can talk to a person:
        <a class="underline underline-offset-4" :href="`https://${HELP}`" target="_blank" rel="noreferrer">{{ HELP }}</a>
      </p>
      <div class="grid grid-cols-[3.5rem_minmax(0,1fr)] border-b">
        <span class="border-r p-4 text-sm">000</span>
        <p class="p-4 text-lg leading-snug font-semibold">How do you do. Please tell me your problem.</p>
      </div>
      <article v-for="t in doc.turns" :key="t.id" class="grid grid-cols-[3.5rem_minmax(0,1fr)] border-b">
        <span class="border-r p-4 text-sm">{{ num(t.id) }}</span>
        <div class="p-4">
          <p class="break-words">{{ t.input }}</p>
          <p v-if="t.outside && (done(t) || textOf(t))" class="mt-4 inline-block bg-green px-2 py-1 text-sm text-white">{{ t.outside.wire }}</p>
          <p class="mt-4 min-h-6 text-lg leading-snug font-semibold break-words" :aria-hidden="!done(t)">
            {{ textOf(t) }}<span v-if="!done(t)" class="ml-0.5 inline-block h-[1em] w-[0.55em] translate-y-[0.15em] bg-black" />
          </p>
          <button v-if="done(t)" class="mt-3 text-sm underline underline-offset-4 hover:no-underline" @click="showTrace(t.id)">
            Why this answer?
          </button>
        </div>
      </article>
      <p class="sr-only" aria-live="polite">{{ latest && done(latest) ? latest.reply : '' }}</p>
    </section>

    <form class="flex min-w-0 lg:border-t lg:border-r" @submit.prevent="submit">
      <label for="say" class="sr-only">Your message to Milo</label>
      <input
        id="say" v-model="doc.draft" class="min-w-0 flex-1 p-4 font-mono text-lg outline-offset-[-3px] placeholder:text-black/60 lg:p-6"
        maxlength="240" autocomplete="off" :placeholder="doc.quiet ? 'Your message' : 'My mother is afraid of me'" @keydown="noteKey($event.key)"
      />
      <button class="border-l bg-black px-6 font-semibold text-white hover:bg-white hover:text-black lg:px-10">
        {{ doc.busy ? 'Skip' : 'Send' }}
      </button>
    </form>
  </main>
</template>
