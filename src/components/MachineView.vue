<script setup>
import { ref, watch } from 'vue'
import AppWindow from './AppWindow.vue'
import BlotTalk from './BlotTalk.vue'
import BookTalk from './BookTalk.vue'
import CatTalk from './CatTalk.vue'
import ClockTalk from './ClockTalk.vue'
import LibraryIndex from './LibraryIndex.vue'
import TheInventory from './TheInventory.vue'
import TheMachine from './TheMachine.vue'
import TheConversation from './TheConversation.vue'
import MessageComposer from './MessageComposer.vue'
import { doc, give, goInside, goInsideYou, lookAt, stepBack } from '../doc.js'
import { CHAPTERS, game, nameOf } from '../game.js'

// Everything in the room can be reached with the keyboard too. These buttons only show while they have the focus.
const HIDDEN = 'btn sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10'
const machine = ref(null)
const inventory = ref(null)
// The conversation slides in once, when the door opens, and not whenever the room is shown again.
const arrived = ref(false)
watch(() => doc.opened, (opened) => { if (opened === null) arrived.value = false })
</script>

<template>
  <main class="relative grid overflow-hidden grid-cols-[minmax(0,1fr)] h-[calc(100dvh-var(--header))] grid-rows-[max(40dvh,min(20.25rem,50dvh))_minmax(0,1fr)]">
    <section class="relative" aria-label="The room">
      <TheMachine ref="machine" :use-held="(who) => inventory.useHeld(who)" :holding="inventory?.holding" />
      <nav aria-label="In the room">
        <button v-if="doc.talk !== 'milo'" :class="HIDDEN" @click="lookAt('milo')">Go to Mi-Lo</button>
        <button v-if="doc.talk !== 'shelf'" :class="HIDDEN" @click="lookAt('shelf')">Go to the bookcase</button>
        <button v-if="doc.talk !== 'clock'" :class="HIDDEN" @click="lookAt('clock')">Go to the clock</button>
        <button v-if="doc.talk !== 'blot'" :class="HIDDEN" @click="lookAt('blot')">Go to the picture</button>
        <button v-if="game.cat === 'window' && doc.talk !== 'cat'" :class="HIDDEN" @click="lookAt('cat')">Go to the cat</button>
        <template v-for="item in game.items" :key="item.id">
          <button v-if="game.cat === 'window'" :class="HIDDEN" @click="give(item, 'cat')">{{ nameOf(item) }}: give it to the cat</button>
          <button v-if="item.id === 'lever'" :class="HIDDEN" @click="give(item, 'clock')">{{ nameOf(item) }}: give it to the clock</button>
          <button :class="HIDDEN" @click="give(item, 'milo')">{{ nameOf(item) }}: put it into the machine</button>
        </template>
      </nav>
    </section>
    <!-- What you carry, the conversation, and the ways in and out. On narrow screens, the conversation gets a row of its own. -->
    <div class="grid min-h-0 grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 border-t-2 p-2 pr-3 pb-3 sm:p-5 lg:grid-cols-[minmax(7.5rem,1fr)_minmax(0,56rem)_minmax(10rem,1fr)] lg:grid-rows-1 lg:gap-x-5" :class="{ arrive: doc.opened !== null && !arrived }" @animationend.self="arrived = true">
      <div class="max-lg:self-center lg:justify-self-end">
        <TheInventory ref="inventory" :target-at="(x, y) => machine.whoAt(x, y)" />
      </div>
      <div class="flex flex-wrap justify-end gap-2 max-lg:text-sm lg:order-last lg:flex-col lg:items-start lg:justify-start lg:gap-3">
        <button v-if="doc.talk !== 'milo'" class="btn" :disabled="doc.busy" @click="stepBack">{{ doc.talk === 'book' ? 'Close the book' : 'Step back' }}</button>
        <button v-if="doc.talk !== 'shelf'" class="btn" :disabled="doc.busy || Boolean(game.scene)" @click="goInside()">Enter its thinking system</button>
        <button v-if="doc.talk === 'milo' && game.reached > CHAPTERS.length" class="btn" :disabled="doc.busy || Boolean(game.scene)" @click="goInsideYou">Enter yours</button>
      </div>
      <div class="min-h-0 max-lg:col-span-2">
        <CatTalk v-if="doc.talk === 'cat'" />
        <ClockTalk v-else-if="doc.talk === 'clock'" />
        <BlotTalk v-else-if="doc.talk === 'blot'" />
        <LibraryIndex v-else-if="doc.talk === 'shelf'" />
        <BookTalk v-else-if="doc.talk === 'book'" :key="game.openedAt" />
        <AppWindow v-else title="Conversation" class="mx-auto h-full max-w-4xl">
          <TheConversation class="flex-1" />
          <MessageComposer />
        </AppWindow>
      </div>
    </div>
  </main>
</template>
