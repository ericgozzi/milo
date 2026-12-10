<script setup>
import { computed } from 'vue'
import Pipe from './MachinePipe.vue'
import Lamp from './MachineLamp.vue'
import { doc, latest, live } from '../doc.js'
import { TELETYPE_EVERY } from '../engine/script.js'

const RED = '#e30613'
const BLUE = '#0047ab'
const YELLOW = '#ffd400'
const GREEN = '#00804a'

// Goes dark for anything serious: no light show around a crisis.
const dark = computed(() => live.value.crisis || latest.value?.source === 'crisis' && !doc.draft)
const at = (stage) => doc.stage === stage && !dark.value
const shown = computed(() => (dark.value ? { words: 0, keywords: 0, topRank: 0, pronouns: 0 } : live.value))

// After a reply, the rank dial keeps pointing at the keyword that produced it.
const rank = computed(() => doc.draft || dark.value ? shown.value.topRank : latest.value?.rule?.rank ?? 0)
const stored = computed(() => latest.value?.memory.stack.length ?? 0)
const misses = computed(() => latest.value?.misses.count ?? 0)

const bits = computed(() => Array.from({ length: 8 }, (_, i) => Boolean(doc.keyCode & (128 >> i))))
const KEYS = Array.from({ length: 40 }, (_, i) => ({ x: 68 + (i % 10) * 16, y: 505 + Math.floor(i / 10) * 22 }))

// Needle angles run from -120° to 120°. Rank is compressed so that 0 to 10 stays readable.
const angle = (v, max) => -120 + 240 * Math.min(1, Math.max(0, v / max))
const rankAngle = computed(() => angle(Math.sqrt(rank.value), Math.sqrt(50)))
const wordAngle = computed(() => angle(shown.value.words, 20))
const ticks = Array.from({ length: 11 }, (_, i) => -120 + i * 24)
</script>

<template>
  <svg viewBox="30 20 930 680" class="block h-full w-full" role="img" aria-label="Line drawing of a 1960s computer with pipes, dials, tape reels and indicator lamps">
    <g stroke="#000" stroke-width="2" fill="#fff" stroke-linejoin="miter">
      <path d="M30 690H960" stroke-width="3" />

      <!-- Pipes, drawn first so cabinets cover their ends -->
      <Pipe d="M145 420V310" :color="BLUE" :active="at('reflect')" :shake="doc.typing && !dark" />
      <Pipe d="M100 160V100Q100 80 120 80H390Q410 80 410 100V180" :color="BLUE" :active="at('reflect')" />
      <Pipe d="M230 540H340" :color="RED" :active="at('input') || at('scan')" :shake="doc.typing && !dark" />
      <Pipe d="M230 570H340" color="#000" :active="at('input')" :shake="doc.typing && !dark" />
      <Pipe d="M620 540H730" :color="YELLOW" :active="at('memory')" />
      <Pipe d="M730 230H620" :color="GREEN" :active="at('outside')" />
      <Pipe d="M550 180V100Q550 80 570 80H690Q710 80 710 100V380Q710 400 730 400H860Q880 400 880 420V440" :color="YELLOW" :active="at('memory')" />
      <Pipe d="M480 600V635Q480 655 500 655H960" color="#000" :active="at('output')" />

      <!-- Reflector: vacuum tubes -->
      <path d="M60 310V690M230 310V420" stroke-width="1" />
      <rect x="50" y="160" width="190" height="150" />
      <text x="62" y="182" class="label">Reflector</text>
      <g v-for="i in 4" :key="i" :transform="`translate(${34 + i * 44} 0)`">
        <path d="M-13 280V226Q-13 204 0 204T13 226V280Z" />
        <path
          d="M-13 280V226Q-13 204 0 204T13 226V280Z" :fill="BLUE"
          :class="['glow', { on: at('reflect') || shown.pronouns >= i, flicker: doc.typing && shown.pronouns >= i }]"
        />
        <path d="M-5 280V232H5V280M-5 244H5M-5 256H5" fill="none" stroke-width="1" />
        <rect x="-17" y="280" width="34" height="12" />
        <path d="M-9 292V300M0 292V300M9 292V300" stroke-width="1" />
      </g>

      <!-- Input: last key as an 8-bit register, and a keyboard -->
      <path d="M70 610V690M220 610V690M70 660H220" />
      <rect x="50" y="420" width="190" height="190" />
      <text x="62" y="442" class="label">Input</text>
      <g v-for="(bit, i) in bits" :key="i">
        <circle :cx="73 + i * 20.5" cy="466" r="7" :fill="bit && !dark ? '#000' : '#fff'" />
      </g>
      <path d="M50 486H240" stroke-width="1" />
      <rect
        v-for="(k, i) in KEYS" :key="`k${i}`" :x="k.x - 5" :y="k.y - 5" width="12" height="14"
        stroke-width="1" :fill="doc.typing && !dark && doc.keyCode % 40 === i ? '#000' : '#fff'"
      />
      <rect x="95" y="588" width="100" height="10" stroke-width="1" :fill="doc.typing && !dark && doc.keyCode === 32 ? '#000' : '#fff'" />

      <!-- Milo -->
      <path d="M360 600V690M600 600V690" stroke-width="8" />
      <rect x="330" y="180" width="300" height="420" stroke-width="3" />
      <rect x="342" y="192" width="276" height="396" stroke-width="1" />
      <g v-for="[x, y] in [[352, 202], [608, 202], [352, 578], [608, 578]]" :key="`${x}${y}`" stroke-width="1">
        <circle :cx="x" :cy="y" r="4" /><path :d="`M${x - 3} ${y - 3}l6 6`" />
      </g>

      <g v-for="dial in [{ x: 412, a: rankAngle, name: 'Rank' }, { x: 548, a: wordAngle, name: 'Words' }]" :key="dial.name" :transform="`translate(${dial.x} 280)`">
        <circle r="58" /><circle r="50" stroke-width="1" />
        <path v-for="t in ticks" :key="t" d="M0 -50V-40" :transform="`rotate(${t})`" />
        <path d="M-4 12L0 -44L4 12Z" fill="#000" stroke="none" class="needle" :style="{ transform: `rotate(${dial.a}deg)` }" />
        <circle r="7" fill="#000" />
        <text y="35" text-anchor="middle" class="label">{{ dial.name }}</text>
      </g>

      <rect x="372" y="366" width="216" height="44" />
      <Lamp
        v-for="i in 6" :key="`r${i}`" :x="370 + i * 31.4" :y="388" :color="RED"
        :on="shown.keywords >= i" :blink="doc.typing" :chase="at('scan') ? i - 1 : null"
      />

      <!-- Print head: the paper moves while a reply is printed -->
      <rect x="380" y="440" width="200" height="22" fill="#000" />
      <g :class="{ feed: at('output') }">
        <path d="M396 451H564V492H396Z" stroke-width="1.5" />
        <path d="M408 464H540M408 473H552M408 482H500" stroke-width="1" />
      </g>
      <path v-for="i in 4" :key="`v${i}`" :d="`M400 ${505 + i * 14}H560`" stroke-width="3" />

      <!-- Outside line: antenna, counter, teletype -->
      <path d="M815 160V60M790 160L815 100L840 160M798 140H832M806 120H824" fill="none" />
      <path d="M780 40Q815 78 850 40Z" /><path d="M815 56V32" /><circle cx="815" cy="30" r="4" fill="#000" />
      <g v-if="at('outside')" fill="none" :stroke="GREEN" stroke-width="5" class="waves">
        <path d="M762 34Q766 62 786 76" /><path d="M868 34Q864 62 844 76" />
      </g>
      <rect x="730" y="160" width="190" height="150" />
      <text x="742" y="182" class="label">Outside line</text>
      <Lamp
        v-for="i in TELETYPE_EVERY" :key="`g${i}`" :x="725 + i * 50" :y="212" :r="13" :color="GREEN"
        :on="!dark && (misses >= i || shown.weather)" :blink="shown.weather && doc.typing" :chase="at('outside') ? i - 1 : null"
      />
      <rect x="750" y="246" width="150" height="46" />
      <path v-for="i in 14" :key="`t${i}`" :d="`M${752 + i * 10} 254v${(i * 7) % 3 ? 8 : 16}m0 6v${(i * 5) % 4 ? 4 : 10}`" stroke-width="3" :stroke="at('outside') ? GREEN : '#000'" />

      <!-- Memory: tape reels and one lamp per stored phrase -->
      <path d="M750 610V690M900 610V690M750 672H900" />
      <rect x="730" y="440" width="190" height="170" />
      <text x="742" y="462" class="label">Memory</text>
      <g v-for="x in [782, 868]" :key="x" :transform="`translate(${x} 512)`">
        <circle r="36" />
        <g :class="{ spin: at('memory') }">
          <circle v-for="a in [0, 120, 240]" :key="a" r="9" cy="-20" :transform="`rotate(${a})`" stroke-width="1.5" />
        </g>
        <circle r="5" fill="#000" />
      </g>
      <path d="M782 548H868" />
      <Lamp
        v-for="i in 6" :key="`y${i}`" :x="730 + i * 27.2" :y="580" :r="8" :color="YELLOW"
        :on="!dark && (stored >= i || (shown.memory && stored + 1 === i))" :blink="shown.memory && stored + 1 === i"
        :chase="at('memory') ? i - 1 : null"
      />
    </g>
  </svg>
</template>

<style scoped>
.label { font: 600 14px var(--font-mono); fill: #000; stroke: none; }
.needle { transition: transform 0.25s cubic-bezier(0.3, 1.6, 0.6, 1); }
.glow { opacity: 0; }
.glow.on { opacity: 1; }
.glow.flicker { animation: flicker 0.36s steps(1) infinite; }
@keyframes flicker { 50% { opacity: 0.35; } }
.spin { animation: spin 0.9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.waves { animation: flicker 0.36s steps(1) infinite; }
.feed { animation: feed 0.18s steps(2) infinite; }
@keyframes feed { to { transform: translateY(5px); } }
</style>
