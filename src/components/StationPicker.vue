<script setup>
import { computed, ref } from 'vue'
import { clearStation, locate, setCity, station } from '../weather.js'
import { describeWeather } from '../engine/weather-codes.js'

const open = ref(false)
const city = ref('')
const summary = computed(() => {
  const r = station.reading
  if (r) return `${r.place}, ${Math.round(r.temp)}°, ${describeWeather(r.code)}`
  return station.current ? `${station.current.place}, no reading` : 'Set your city'
})

async function pick(task) {
  if (await task()) {
    city.value = ''
    open.value = false
  }
}
</script>

<template>
  <div class="relative flex min-w-0 border-l" @keydown.esc="open = false">
    <button class="w-full truncate px-4 text-left text-sm hover:bg-black hover:text-white" :aria-expanded="open" @click="open = !open">
      {{ summary }}
    </button>
    <div v-if="open" class="absolute top-full right-0 z-10 mt-px w-[min(22rem,100vw)] border-b border-l bg-white p-4 text-sm">
      <p>Milo sometimes brings up the weather. Without a city, it brings up the time.</p>
      <form class="mt-4 flex border" @submit.prevent="city.trim() && pick(() => setCity(city.trim()))">
        <label for="city" class="sr-only">City</label>
        <input id="city" v-model="city" class="min-w-0 flex-1 p-2" placeholder="City" autocomplete="off" />
        <button class="border-l bg-black px-4 text-white disabled:opacity-50" :disabled="station.busy">{{ station.busy ? 'Wait' : 'Set' }}</button>
      </form>
      <div class="mt-3 flex gap-4">
        <button class="underline underline-offset-4" :disabled="station.busy" @click="pick(locate)">Use my location</button>
        <button v-if="station.current" class="underline underline-offset-4" @click="clearStation">Remove city</button>
      </div>
      <p v-if="station.error" class="mt-3 font-semibold" role="alert">{{ station.error }}</p>
      <p class="mt-4">Weather by <a class="underline underline-offset-4" href="https://open-meteo.com" target="_blank" rel="noreferrer">Open-Meteo</a>. Your conversation never leaves this page.</p>
    </div>
  </div>
</template>
