<script setup>
defineProps({ d: String, color: String, active: Boolean, shake: Boolean })
</script>

<template>
  <g :class="{ shake }" fill="none">
    <path :d="d" stroke="#000" stroke-width="19" />
    <path :d="d" stroke="#fff" stroke-width="15" />
    <path :d="d" stroke="#000" stroke-width="1" stroke-dasharray="1 9" />
    <path v-if="active" :d="d" :stroke="color" stroke-width="9" class="pulse" />
  </g>
</template>

<style scoped>
.pulse { stroke-dasharray: 26 14; animation: flow 0.35s linear infinite; }
@keyframes flow { to { stroke-dashoffset: -40; } }
.shake { animation: shake 0.12s linear infinite; }
@keyframes shake { 25% { transform: translate(1px, -1px); } 75% { transform: translate(-1px, 1px); } }
</style>
