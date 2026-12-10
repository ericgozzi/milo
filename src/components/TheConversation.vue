<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { doc, GREETING, goInside, latest, submit } from '../doc.js'

const STARTERS = ['My mother is afraid of me', 'I had a strange dream', 'I feel tired today', 'What is a Rorschach test?', 'Is the moon full?']
const STATUS = {
  input: 'Reading your message',
  scan: 'Looking for keywords',
  reflect: 'Turning the pronouns around',
  memory: 'Going through the memory',
  outside: 'Listening to the outside line',
}
// The site mentioned in the safety reply should be a real link.
const HELP = 'findahelpline.com'

const roll = ref(null)
const following = ref(true) // false once the reader scrolls up
const done = (t) => doc.printing?.id !== t.id
const textOf = (t) => (done(t) ? t.reply : doc.printing.text)
const status = computed(() => {
  if (!doc.busy || doc.printing?.text) return null
  return doc.lookingUp ? `Looking up “${doc.lookingUp}” on Wikipedia` : STATUS[doc.stage]
})

// Splits a message around the keyword, or the looked-up word, that decided the answer, so it can be marked.
function marked(t) {
  const word = t.outside?.term ?? t.clauses.flat().find((w) => w.chosen)?.text
  if (!word || !done(t)) return [t.input]
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const hit = t.input.match(new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu'))
  if (!hit) return [t.input]
  return [t.input.slice(0, hit.index), hit[0], t.input.slice(hit.index + hit[0].length)]
}

function start(text) {
  doc.draft = text
  submit()
}

function onScroll() {
  const el = roll.value
  if (el.clientHeight) following.value = el.scrollHeight - el.scrollTop - el.clientHeight < 48
}

async function toEnd() {
  following.value = true
  await nextTick()
  roll.value?.scrollTo(0, roll.value.scrollHeight)
}

watch(() => doc.pending, (p) => { if (p) toEnd() })
watch([() => doc.turns.length, () => doc.printing?.text, status, () => doc.inside], () => { if (following.value) toEnd() })

// Keep the newest message in view when the window or the on-screen keyboard changes the height.
const resized = new ResizeObserver(() => { if (following.value && doc.turns.length) toEnd() })
onMounted(() => resized.observe(roll.value))
onBeforeUnmount(() => resized.disconnect())
</script>

<template>
  <div class="relative min-h-0">
    <section ref="roll" class="relative h-full overflow-y-auto px-4 [scrollbar-gutter:stable_both-edges]" aria-label="Conversation" tabindex="0" @scroll.passive="onScroll">
      <p v-if="doc.quiet" class="sticky top-0 z-10 -mx-4 border-b-2 bg-white p-3 text-center">
        You can talk to a person:
        <a class="link" :href="`https://${HELP}`" target="_blank" rel="noreferrer">{{ HELP }}</a>
      </p>

      <div class="mx-auto flex max-w-3xl flex-col py-5">
        <p class="milo">{{ GREETING }}</p>

        <div v-if="!doc.turns.length && !doc.pending" class="mt-5 ml-4 flex flex-wrap gap-3" role="group" aria-label="Ways to begin">
          <button v-for="s in STARTERS" :key="s" class="btn" @click="start(s)">{{ s }}</button>
        </div>

        <article v-for="t in doc.turns" :key="t.id" class="flex flex-col">
          <p v-if="t.input !== null" class="you">
            <span class="sr-only">You: </span><template v-for="(part, i) in marked(t)" :key="i"><mark v-if="i === 1" class="rounded-[4px] bg-red px-1 text-white">{{ part }}</mark><template v-else>{{ part }}</template></template>
          </p>
          <template v-if="textOf(t)">
            <p v-if="t.outside" class="mt-5 ml-4 flex w-fit max-w-[85%] border-2 border-b-0"><i class="sig-outside w-6 shrink-0 border-r-2" aria-hidden="true" /><span class="px-3 py-1 font-mono text-sm"><a v-if="t.outside.url" class="link" :href="t.outside.url" target="_blank" rel="noreferrer">{{ t.outside.wire }}</a><template v-else>{{ t.outside.wire }}</template></span></p>
            <p class="milo" :class="t.outside ? 'mt-0' : 'mt-5'" :aria-hidden="!done(t)">
              <span class="sr-only">Mi-Lo: </span>{{ textOf(t) }}<span v-if="!done(t)" class="ml-0.5 inline-block h-[1em] w-[0.55em] translate-y-[0.15em] bg-black" />
            </p>
            <button class="link mt-2 ml-4 w-fit text-sm font-medium" :class="{ invisible: !done(t) }" @click="goInside(t.id)">
              Why this answer?
            </button>
          </template>
        </article>

        <p v-if="doc.pending" class="you">{{ doc.pending }}</p>
        <p v-if="status" class="mt-4 flex items-center gap-3 py-3 font-mono text-sm">
          <span class="flex gap-1" aria-hidden="true"><i v-for="i in 3" :key="i" class="dot" :style="{ animationDelay: `${i * 150}ms` }" /></span>
          {{ status }}
        </p>
      </div>
      <p class="sr-only" aria-live="polite">{{ latest && done(latest) ? latest.reply : '' }}</p>
    </section>

    <button v-if="!following" class="absolute bottom-3 left-1/2 -translate-x-1/2 btn" @click="toEnd">
      Jump to latest
    </button>
  </div>
</template>

<style scoped>
/* Mi-Lo prints on paper that curls over at the top left; you write in solid ink. */
.milo, .you { position: relative; width: fit-content; max-width: 85%; padding: 0.5rem 1rem; overflow-wrap: anywhere; font-size: 1.125rem; font-weight: 500; line-height: 1.45; }
.milo { margin-left: 1rem; border: 2px solid #000; border-radius: 0 12px 12px 12px; background: #fff; }
.milo::before { content: ''; position: absolute; top: -2px; left: -16px; width: 16px; height: 28px; border-radius: 12px 0 0 0; background: #000; }
.you { align-self: flex-end; margin-top: 1.25rem; border-radius: 12px 12px 2px 12px; background: #000; color: #fff; white-space: pre-line; }
.dot { width: 0.5rem; height: 0.5rem; background: #000; animation: dot 0.9s steps(1) infinite; }
@keyframes dot { 33% { opacity: 0.2; } }
</style>
