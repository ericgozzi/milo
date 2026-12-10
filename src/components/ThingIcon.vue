<script setup>
import { onMounted, ref, watch } from 'vue'
import { createKit } from '../scene/kit.js'
import { THINGS } from '../scene/things.js'

const props = defineProps({ id: String })
const canvas = ref(null)
const SIZE = 168
function draw() {
  const ctx = canvas.value.getContext('2d')
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, SIZE, SIZE)
  ctx.setTransform(SIZE / 26, 0, 0, SIZE / 26, SIZE / 2, SIZE / 2)
  THINGS[props.id](createKit(ctx))
}
onMounted(draw)
watch(() => props.id, draw)
</script>

<template><canvas ref="canvas" :width="SIZE" :height="SIZE" aria-hidden="true" /></template>
