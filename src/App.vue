<script setup>
import { onMounted, ref } from 'vue'
import MachineView from './components/MachineView.vue'
import StationPicker from './components/StationPicker.vue'
import TheEntrance from './components/TheEntrance.vue'
import TheInside from './components/TheInside.vue'
import TheQuests from './components/TheQuests.vue'
import { doc, leaveDemo, restart } from './doc.js'
import { refreshEvents } from './events.js'
import { game } from './game.js'
import { setSound, sound } from './sound.js'
import { refreshReading } from './weather.js'

// The whole story is lost with a restart, so it takes two clicks.
const sure = ref(false)
function again() {
  if (sure.value) restart()
  sure.value = !sure.value
  if (sure.value) setTimeout(() => { sure.value = false }, 4000)
}

onMounted(() => { refreshReading(); refreshEvents() })
</script>

<template>
  <TheEntrance v-if="!doc.entered" @done="doc.entered = true" />
  <div class="[--header:2.75rem]" :inert="!doc.entered">
    <header class="sticky top-0 z-20 grid h-(--header) grid-cols-[auto_minmax(0,1fr)] border-b-2 bg-white">
      <div class="flex">
        <p class="flex items-center border-r-2 px-3 font-semibold sm:px-4 lg:px-6">Mi-Lo</p>
        <TheQuests />
      </div>
      <div class="flex min-w-0 justify-end">
        <StationPicker />
        <button class="shrink-0 px-3 text-sm font-medium hover:bg-black hover:text-white sm:px-4" :aria-pressed="sound.on" aria-label="Sound" @click="setSound(!sound.on)">
          <svg viewBox="0 0 24 20" class="inline h-5 w-6 fill-none stroke-current stroke-2" aria-hidden="true"><path class="fill-current" d="M2 7h4l5-4v14l-5-4H2z" /><path v-if="sound.on" d="M14.5 7q2 3 0 6M18 4q4 6 0 12" /><path v-else d="M15 7l6 6M21 7l-6 6" /></svg>
          <span class="ml-1.5 max-sm:hidden">{{ sound.on ? 'Sound on' : 'Sound off' }}</span>
        </button>
        <button v-if="doc.demo" class="shrink-0 bg-black px-3 text-sm font-medium text-white hover:bg-white hover:text-black sm:px-4" @click="leaveDemo">Leave the demo</button>
        <button v-else class="shrink-0 px-3 text-sm font-medium hover:bg-black hover:text-white disabled:pointer-events-none disabled:opacity-40 sm:px-4" :class="{ 'bg-black text-white': sure }" :disabled="!doc.turns.length && !game.said.length" @click="again">
          {{ sure ? 'Forget everything?' : 'Restart' }}
        </button>
      </div>
    </header>
    <MachineView v-show="!doc.inside" />
    <TheInside v-if="doc.inside" />
  </div>
</template>
