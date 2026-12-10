<script setup>
defineProps({
  x: Number, y: Number, color: String,
  r: { type: Number, default: 10 },
  on: Boolean, // steady light
  blink: Boolean, // flickers while on
  chase: { type: Number, default: null }, // position in a running sequence
})
</script>

<template>
  <g :transform="`translate(${x} ${y})`" stroke="#000" stroke-width="2">
    <circle :r="r + 4" fill="#fff" stroke-width="1" />
    <circle :r="r" fill="#fff" />
    <path :d="`M${-r * 0.4} ${r * 0.45}V${-r * 0.1}l${r * 0.4} ${r * 0.3}l${r * 0.4} ${-r * 0.3}V${r * 0.45}`" fill="none" stroke-width="1" />
    <circle
      v-if="on || chase !== null" :r="r" :fill="color"
      :class="{ blink: on && blink && chase === null, chase: chase !== null }"
      :style="chase !== null ? { animationDelay: `${chase * 70}ms` } : null"
    />
  </g>
</template>

<style scoped>
.blink { animation: blink 0.36s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.chase { animation: chase 0.45s steps(1) infinite both; }
@keyframes chase { 0% { opacity: 1; } 45% { opacity: 0; } }
</style>
