<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { doc, restart } from '../doc.js'
import { createKit, INK, WHITE } from '../scene/kit.js'

// The corridor outside the room. The door opens onto the real room, which is already there behind this canvas.
const emit = defineEmits(['done'])
const canvas = ref(null)
const button = ref(null)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const OPEN_MS = 1500
const WALK_MS = 1300
const SANS = "'Geist Variable', sans-serif"
const [DOOR_W, DOOR_H] = [150, 262]
let opened = null
const leaving = ref(false)
let frame

function enter() {
  doc.opened ??= reduced.matches ? -Infinity : performance.now()
  if (reduced.matches) emit('done')
  else opened ??= performance.now()
  leaving.value = true
}
const clamp = (v) => Math.min(1, Math.max(0, v))
const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2)

function draw(ms) {
  const el = canvas.value
  const dpr = Math.min(2, devicePixelRatio)
  const [w, h] = [Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)]
  if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h })
  const t = reduced.matches ? 0 : ms / 1000
  const since = opened === null ? 0 : performance.now() - opened
  const swing = ease(clamp(since / OPEN_MS))
  const walk = ease(clamp((since - OPEN_MS * 0.7) / WALK_MS))
  if (walk >= 1) return emit('done')
  frame = requestAnimationFrame(draw)

  const ctx = el.getContext('2d')
  const k = createKit(ctx)
  const scale = Math.min(w / 210, h / 350)
  // Walking in: the doorway grows until it is larger than the screen.
  const grown = scale * (1 + walk * (Math.max(w / (DOOR_W * scale), h / (DOOR_H * scale)) * 1.25 - 1))
  const middle = h / 2 + 6 * scale * (1 - walk)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = WHITE
  ctx.fillRect(0, 0, w, h)
  // 0, 0 is the middle of the threshold.
  ctx.setTransform(grown, 0, 0, grown, w / 2, middle + (DOOR_H / 2) * grown)
  const side = w / scale

  k.line([[-side, 0], [side, 0]], 1.6)
  k.line([[-side, -13], [side, -13]], 1.2)
  for (let i = -24; i <= 24; i++) k.line([[i * 34, 0], [i * 62, 90]], 0.7)
  // Somebody has walked in before you.
  for (let i = 0; i < 6; i++) {
    k.at(-96 + i * 15, 34 - i * 5 + (i % 2) * 5, () => {
      k.ellipse(0, 1.5, 3.2, 2.2, INK, 0)
      for (const d of [-3, -1, 1, 3]) k.circle(d, -2.2 - (Math.abs(d) < 2 ? 0.8 : 0), 0.9, INK, 0)
    }, 0.9)
  }
  if (side > 330) drawCoats(k)

  // The frame, and the hole through which the room can be seen
  const [left, top] = [-DOOR_W / 2, -DOOR_H]
  k.box(left - 11, top - 11, DOOR_W + 22, DOOR_H + 11, WHITE, 2, 1.8)
  k.box(left, top, DOOR_W, DOOR_H, WHITE, 0, 1.6)
  if (swing > 0) ctx.clearRect(left, top, DOOR_W, DOOR_H)

  // The door, hinged on the left
  if (swing < 0.999) {
    ctx.save()
    ctx.translate(left, 0)
    ctx.transform(Math.cos((swing * Math.PI) / 2), -swing * 0.1, 0, 1, 0, 0)
    drawDoor(k, t)
    ctx.restore()
  }
}

function drawDoor(k, t) {
  const c = DOOR_W / 2
  const write = (text, y, size, weight) => k.text(text, c, y - DOOR_H, size, { align: 'center', font: SANS, weight })
  k.box(0, -DOOR_H, DOOR_W, DOOR_H, WHITE, 0, 1.8)
  k.box(13, -DOOR_H * 0.36, DOOR_W - 26, DOOR_H * 0.36 - 15, WHITE, 1, 1.2)
  // The sign
  k.box(13, 22 - DOOR_H, DOOR_W - 26, 112, WHITE, 3, 1.5)
  for (const x of [19, DOOR_W - 19]) for (const y of [28, 128]) k.circle(x, y - DOOR_H, 1.3, INK, 0)
  write(doc.back ? 'Welcome back to' : 'Welcome to', 47, 13, 500)
  write('psychoanalysis', 64, 14.5, 750)
  k.line([[c - 12, 77 - DOOR_H], [c + 12, 77 - DOOR_H]], 1)
  write('Mi-Lo', 97, 14.5, 750)
  write(doc.back ? 'remembers you.' : 'will help you.', 113, 13, 500)
  // The handle, with a tag that swings in the draught
  k.box(DOOR_W - 13, -119, 9, 26, WHITE, 3, 1.2)
  k.box(DOOR_W - 30, -110, 23, 5, WHITE, 2.5, 1.2)
  k.at(DOOR_W - 24, -106, () => {
    k.line([[0, 0], [0, 9]], 0.8)
    k.box(-17, 9, 34, 14, INK, 2)
    k.text('Come in', 0, 18.4, 7, { align: 'center', font: SANS, weight: 600, fill: WHITE })
  }, Math.sin(t * 1.8) * 0.09)
}

// A coat stand with a long coat and a hat, and an umbrella. Whose are they?
function drawCoats(k) {
  k.at(-132, 8, () => {
    k.line([[0, 0], [0, -170]], 3)
    for (const s of [-1, 1]) {
      k.line([[0, -6], [s * 18, 2]], 2.4)
      k.line([[0, -158], [s * 16, -170]], 2.4)
    }
    k.path('M12 -166C26 -160 30 -120 32 -62H2C0 -120 4 -160 12 -166Z', WHITE, 1.5)
    k.line([[15, -158], [16, -64]], 0.9)
    k.box(-30, -176, 28, 3.6, INK, 1)
    k.box(-24, -188, 16, 13, INK, 2)
  })
  k.at(136, 4, () => {
    k.line([[4, -42], [-3, -92], [-9, -95], [-11, -88]], 2)
    k.path('M6 -40L-4 -82L-7 -40Z', INK)
    k.box(-13, -44, 26, 44, WHITE, 2, 1.5)
    k.line([[-13, -34], [13, -34]], 0.9)
  })
}

onMounted(() => {
  button.value.focus({ preventScroll: true })
  frame = requestAnimationFrame(draw)
})
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <button ref="button" class="fixed inset-0 z-40 block size-full cursor-default outline-none" :aria-label="doc.back ? 'Welcome back to psychoanalysis. Mi-Lo remembers you. Come in.' : 'Welcome to psychoanalysis. Mi-Lo will help you. Come in.'" @click="enter">
    <canvas ref="canvas" class="block size-full" aria-hidden="true" />
  </button>
  <button v-if="doc.back && !leaving" class="btn fixed bottom-4 left-1/2 z-40 -translate-x-1/2" @click="restart">Forget me, and start again</button>
</template>
