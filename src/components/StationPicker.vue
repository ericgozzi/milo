<script setup>
import { computed, ref } from 'vue'
import { clearStation, locate, setCity, station } from '../weather.js'
import { outside, setLookUp } from '../events.js'
import { keeping, setKeeping } from '../save.js'
import { describeWeather } from '../engine/weather-codes.js'

const SOURCES = [['Open-Meteo', 'https://open-meteo.com'], ['USGS', 'https://earthquake.usgs.gov'], ['NOAA', 'https://www.swpc.noaa.gov'], ['Where the ISS at', 'https://wheretheiss.at'], ['Wikipedia', 'https://en.wikipedia.org']]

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
  <div class="relative flex min-w-0" @keydown.esc="open = false">
    <button class="w-full truncate px-4 text-left text-sm font-medium hover:bg-black hover:text-white" :aria-expanded="open" @click="open = !open">
      {{ summary }}
    </button>
    <div v-if="open" class="absolute top-full right-0 z-10 window mt-2 w-[22rem] p-4 text-sm max-sm:fixed max-sm:inset-x-3 max-sm:top-(--header) max-sm:w-auto">
      <p>Mi-Lo sometimes brings up the weather. Without a city, it brings up the time.</p>
      <form class="mt-4 flex rounded-[5px] border-2" @submit.prevent="city.trim() && pick(() => setCity(city.trim()))">
        <label for="city" class="sr-only">City</label>
        <input id="city" v-model="city" class="min-w-0 flex-1 px-3 py-1" placeholder="City" autocomplete="off" />
        <button class="bg-black px-4 text-white disabled:opacity-50" :disabled="station.busy">{{ station.busy ? 'Wait' : 'Set' }}</button>
      </form>
      <div class="mt-3 flex gap-4">
        <button class="link" :disabled="station.busy" @click="pick(locate)">Use my location</button>
        <button v-if="station.current" class="link" @click="clearStation">Remove city</button>
      </div>
      <p v-if="station.error" class="mt-3 font-semibold" role="alert">{{ station.error }}</p>
      <label class="mt-4 flex items-start gap-2 border-t-2 pt-4 font-medium">
        <input type="checkbox" class="mt-0.5 size-4 accent-black" :checked="outside.lookUp" @change="setLookUp($event.target.checked)" />
        Look up unknown words on Wikipedia
      </label>
      <p class="mt-2">Only the word itself is sent, never your message. Nothing else you write leaves this page.</p>
      <label class="mt-4 flex items-start gap-2 border-t-2 pt-4 font-medium">
        <input type="checkbox" class="mt-0.5 size-4 accent-black" :checked="keeping.on" @change="setKeeping($event.target.checked)" />
        Remember this session on this device
      </label>
      <p class="mt-2">Your messages are kept in this browser, so that you can come back. Restart deletes them. So does switching this off.</p>
      <p class="mt-4">
        Data:
        <template v-for="([name, url], i) in SOURCES" :key="url"><a class="link" :href="url" target="_blank" rel="noreferrer">{{ name }}</a>{{ i < SOURCES.length - 1 ? ', ' : '.' }}</template>
      </p>
    </div>
  </div>
</template>
