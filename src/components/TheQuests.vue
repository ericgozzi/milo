<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import ThingIcon from './ThingIcon.vue'
import { doc, playChapter } from '../doc.js'
import { CHAPTERS, game } from '../game.js'

// The quests that have been reached, each of which can be played again. The others do not say what they are.
const open = ref(false)
const root = ref(null)
const state = (i) => (i === game.chapter ? 'You are here' : game.reached > i + 1 || game.solved.includes(CHAPTERS[i].part) ? 'Done' : 'Open')

function choose(i) {
  open.value = false
  playChapter(i)
}
const outside = (e) => { if (!root.value?.contains(e.target)) open.value = false }
onMounted(() => addEventListener('pointerdown', outside))
onBeforeUnmount(() => removeEventListener('pointerdown', outside))
</script>

<template>
  <div ref="root" class="flex" @keydown.esc="open = false">
    <button class="px-3 text-sm font-medium hover:bg-black hover:text-white sm:px-4" :class="{ 'bg-black text-white': open }" :aria-expanded="open" @click="open = !open">Quests</button>
    <div v-if="open" class="window absolute top-full left-2 z-10 mt-2 max-h-[calc(100dvh-4.5rem)] w-[min(27rem,calc(100vw-1.5rem))] overflow-y-auto">
      <ol>
        <li v-for="(c, i) in CHAPTERS" :key="c.name" class="flex min-h-16 items-center gap-3 border-b-2 px-3 py-2 last:border-b-0">
          <template v-if="i < game.reached">
            <ThingIcon v-if="c.part" :id="c.part" class="size-11 shrink-0" />
            <span v-else class="grid size-11 shrink-0 place-items-center font-pixel text-3xl" aria-hidden="true">“…”</span>
            <div class="min-w-0 flex-1">
              <p class="leading-tight font-semibold">{{ c.name }}</p>
              <p class="text-sm">{{ state(i) === 'Done' ? 'Done' : c.text }}</p>
            </div>
            <button class="btn shrink-0 text-sm disabled:opacity-40" :disabled="doc.busy || Boolean(game.scene) || doc.quiet" @click="choose(i)">{{ state(i) === 'Done' ? 'Play again' : 'Start over' }}</button>
          </template>
          <template v-else>
            <span class="grid size-11 shrink-0 place-items-center font-pixel text-3xl" aria-hidden="true">?</span>
            <p>Not found yet</p>
          </template>
        </li>
      </ol>
      <p v-if="game.reached" class="border-t-2 px-3 py-2 text-sm">The story goes on from the quest that you choose. Everything that you have said is kept.</p>
      <p v-else class="border-t-2 px-3 py-2 text-sm">Talk to Mi-Lo for a while. Something will happen.</p>
    </div>
  </div>
</template>
