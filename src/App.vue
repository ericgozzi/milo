<script setup>
import { onMounted } from 'vue'
import MachineView from './components/MachineView.vue'
import MatrixView from './components/MatrixView.vue'
import StationPicker from './components/StationPicker.vue'
import { doc, restart } from './doc.js'
import { refreshReading } from './weather.js'

const TABS = [{ id: 'machine', name: 'Milo' }, { id: 'matrix', name: 'Transformation Matrix' }]
onMounted(refreshReading)
</script>

<template>
  <div class="[--header:3.5rem]">
    <header class="sticky top-0 z-20 grid h-(--header) grid-cols-[auto_minmax(0,1fr)] border-b bg-white lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <nav class="flex" aria-label="Views">
        <button
          v-for="t in TABS" :key="t.id" class="border-r px-4 font-semibold lg:px-6"
          :class="doc.tab === t.id ? 'bg-black text-white' : 'hover:bg-black hover:text-white'"
          :aria-current="doc.tab === t.id ? 'page' : undefined" @click="doc.tab = t.id"
        >
          <span :class="{ 'max-sm:hidden': t.id === 'matrix' }">{{ t.name }}</span>
          <span v-if="t.id === 'matrix'" class="sm:hidden">Matrix</span>
        </button>
      </nav>
      <div class="-ml-px grid min-w-0 grid-cols-[minmax(0,1fr)_auto]">
        <StationPicker />
        <button class="border-l px-4 text-sm hover:bg-black hover:text-white disabled:pointer-events-none disabled:opacity-40" :disabled="!doc.turns.length" @click="restart">
          Restart
        </button>
      </div>
    </header>
    <MachineView v-show="doc.tab === 'machine'" />
    <MatrixView v-if="doc.tab === 'matrix'" />
  </div>
</template>
