<script setup>
import AppWindow from './AppWindow.vue'
import BlotTalk from './BlotTalk.vue'
import BookTalk from './BookTalk.vue'
import CatTalk from './CatTalk.vue'
import ClockTalk from './ClockTalk.vue'
import LibraryIndex from './LibraryIndex.vue'
import TheMachine from './TheMachine.vue'
import TheConversation from './TheConversation.vue'
import MessageComposer from './MessageComposer.vue'
import { doc, give, lookAt } from '../doc.js'
import { game, nameOf } from '../game.js'

// Everything in the room can be reached with the keyboard too. These buttons only show while they have the focus.
const HIDDEN = 'btn sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10'
</script>

<template>
  <main class="grid grid-cols-[minmax(0,1fr)] h-[calc(100dvh-var(--header))] grid-rows-[max(40dvh,min(20.25rem,50dvh))_minmax(0,1fr)]">
    <section class="relative" aria-label="The room">
      <TheMachine />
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
    <div class="min-h-0 border-t-2 p-2 pr-3 pb-3 sm:p-5">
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
  </main>
</template>
