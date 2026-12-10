<script setup>
import { openBook } from '../doc.js'
import { BOOKS } from '../engine/library.js'

// The card index: the same books as in the bookcase, by author.
const surname = (b) => b.author.split(' ').at(-1)
const cards = [...BOOKS].sort((a, b) => surname(a).localeCompare(surname(b)))
</script>

<template>
  <section class="mx-auto flex h-full max-w-5xl flex-col" aria-label="The library">
    <header class="flex shrink-0 items-baseline justify-between gap-4 pb-3">
      <h2 class="font-serif text-3xl">The library</h2>
    </header>
    <ul class="grid min-h-0 flex-1 auto-rows-max grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-x-6 overflow-y-auto border-t-2 pr-3 font-serif">
      <li v-for="b in cards" :key="b.id" class="border-b">
        <button class="group w-full py-2 text-left leading-tight" @click="openBook(b.id)">
          <span class="block text-xl group-hover:underline">{{ b.title }}</span>
          <span class="block text-base">{{ b.author }}, {{ b.year }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>
