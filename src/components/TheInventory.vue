<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { give } from '../doc.js'
import { game, nameOf } from '../game.js'
import ThingIcon from './ThingIcon.vue'

// What you carry. Drag a thing onto the cat or the machine, or pick it up with a click and click where it should go.
// With the keyboard, the buttons in MachineView do the same.
const props = defineProps({ targetAt: Function })
const held = ref(null) // { item, x, y, moved, stays }

function grab(item, e) {
  if (e.button) return
  const same = held.value?.item === item
  held.value = same ? null : { item, x: e.clientX, y: e.clientY, from: [e.clientX, e.clientY], moved: false, stays: false }
  e.currentTarget.releasePointerCapture?.(e.pointerId)
}
function move(e) {
  const h = held.value
  if (!h) return
  Object.assign(h, { x: e.clientX, y: e.clientY })
  if (Math.hypot(h.x - h.from[0], h.y - h.from[1]) > 6) h.moved = true
}
function drop(e) {
  const h = held.value
  if (!h || h.stays) return
  if (!h.moved) { h.stays = true; return } // a click: it stays in your hand
  give(h.item, props.targetAt(e.clientX, e.clientY))
  held.value = null
}
// True if something was in your hand, whether or not it could be used here.
function useHeld(who) {
  if (!held.value) return false
  give(held.value.item, who)
  held.value = null
  return true
}
const cancel = () => { held.value = null }
const onKey = (e) => { if (e.key === 'Escape') cancel() }

const EVENTS = { pointermove: move, pointerup: drop, pointercancel: cancel, keydown: onKey }
onMounted(() => Object.entries(EVENTS).forEach(([name, fn]) => addEventListener(name, fn)))
onBeforeUnmount(() => Object.entries(EVENTS).forEach(([name, fn]) => removeEventListener(name, fn)))
defineExpose({ useHeld, holding: computed(() => Boolean(held.value)) })
</script>

<template>
  <ul v-if="game.items.length" class="window flex p-1 lg:flex-col" aria-label="What you carry">
    <li v-for="item in game.items" :key="item.id">
      <button
        class="block touch-none rounded-[6px] text-center text-sm leading-tight font-medium select-none lg:w-24 lg:p-1.5" :class="{ 'opacity-25': held?.item === item }" :title="nameOf(item)"
        :aria-label="nameOf(item)" tabindex="-1" @pointerdown="grab(item, $event)"
      >
        <ThingIcon :id="item.id" class="mx-auto size-9 lg:size-16" />
        <span class="max-lg:hidden">{{ nameOf(item) }}</span>
      </button>
    </li>
  </ul>
  <Teleport to="body">
    <ThingIcon v-if="held" :id="held.item.id" class="pointer-events-none fixed z-50 size-16 -translate-1/2" :style="{ left: `${held.x}px`, top: `${held.y}px` }" />
  </Teleport>
</template>
