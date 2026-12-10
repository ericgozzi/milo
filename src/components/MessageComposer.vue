<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { doc, noteKey, stepBack, submit } from '../doc.js'

const MAX = 240
const TO = { milo: 'Write to Mi-Lo', cat: 'Write to the cat', book: 'Write to the book', clock: 'Write to the clock', blot: 'What do you see?' }
const field = ref(null)

// Grows with the text, up to the max-height set on the field.
async function fit() {
  await nextTick()
  if (!field.value) return
  field.value.style.height = 'auto'
  field.value.style.height = `${field.value.scrollHeight}px`
}

// On touch screens, focusing would open the keyboard over the machine.
const focus = () => { if (matchMedia('(pointer: fine)').matches) field.value?.focus({ preventScroll: true }) }

function onKey(e) {
  if (e.isComposing) return
  noteKey(e.key)
  if (e.key === 'Escape') stepBack()
  if (e.key !== 'Enter' || e.shiftKey) return
  e.preventDefault()
  submit()
}

watch(() => doc.draft, fit)
watch([() => doc.entered, () => doc.talk, () => doc.busy, () => doc.turns.length], async () => { await nextTick(); focus() })
onMounted(focus)
</script>

<template>
  <form class="shrink-0 border-t-2 p-3" @submit.prevent="submit">
    <div class="mx-auto flex max-w-3xl items-end overflow-hidden rounded-[8px] border-2 focus-within:shadow-[0_0_0_1px_#000]">
      <label for="say" class="sr-only">{{ TO[doc.talk] }}</label>
      <textarea
        id="say" ref="field" v-model="doc.draft" rows="1" :maxlength="MAX" autocomplete="off" enterkeyhint="send"
        class="max-h-32 min-w-0 flex-1 resize-none px-4 py-2.5 text-lg leading-snug outline-none placeholder:text-black/60"
        :placeholder="TO[doc.talk]" @keydown="onKey"
      />
      <span v-if="doc.draft.length > MAX - 40" class="px-3 py-3 font-mono text-sm" :aria-label="`${MAX - doc.draft.length} characters left`">{{ MAX - doc.draft.length }}</span>
      <button
        class="min-w-20 self-stretch bg-black px-5 font-semibold text-white not-disabled:hover:bg-white not-disabled:hover:text-black disabled:bg-white disabled:text-black/60"
        :disabled="!doc.busy && !doc.draft.trim()"
      >
        {{ doc.busy ? 'Skip' : 'Send' }}
      </button>
    </div>
  </form>
</template>
