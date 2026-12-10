<script setup>
defineProps({ title: String, signal: String }) // signal: keyword | reflection | memory | outside
</script>

<template>
  <section class="window flex min-h-0 min-w-0 flex-col" :aria-label="title">
    <div class="flex h-8 shrink-0 items-center border-b-2 px-2">
      <span class="stripes h-[18px] flex-1" aria-hidden="true" />
      <h2 class="flex items-center gap-2 px-3 font-pixel text-2xl leading-none">
        <i v-if="signal" class="size-4 border-2" :class="`sig-${signal}`" aria-hidden="true" />{{ title }}
      </h2>
      <span class="stripes h-[18px] flex-1" aria-hidden="true" />
    </div>
    <slot />
  </section>
</template>
