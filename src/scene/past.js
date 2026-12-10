// The evening when the cat still lived here. The room has been drawn already; this adds the man, and turns it all into a negative.
import { INK, WHITE } from './kit.js'

const SANS = "'Geist Variable', sans-serif"

// `p` runs from 0 to 1.
export function drawPast(k, t, p, machine, w, h) {
  const { ctx } = k
  const speaks = p > 0.2 && p < 0.72
  const x = Math.max(22, machine.x - 26)
  k.at(x, machine.y + 156, () => {
    ctx.globalAlpha = k.clamp(p * 12)
    // A long coat, a hat, and one arm held out towards the window
    for (const s of [-1, 1]) k.box(s * 6 - 5, -8, 11, 8, INK, 2)
    k.path('M-15 -6L-10 -62C-8 -70 8 -70 10 -62L15 -6Z', WHITE, 1.5)
    k.line([[0, -60], [0, -8]], 1)
    for (let i = 0; i < 4; i++) k.circle(3, -54 + i * 11, 1, INK, 0)
    const wave = speaks ? Math.sin(t * 5) * 0.12 : 0
    k.at(-8, -60, () => k.box(-25, -4, 27, 8, WHITE, 4, 1.4), 0.35 + wave)
    k.at(8, -60, () => k.box(-4, 0, 8, 32, WHITE, 4, 1.4), -0.12)
    k.circle(0, -77, 9, WHITE, 1.5)
    for (const eye of [-5, 0]) k.circle(eye, -78, 1, INK, 0)
    k.line([[-6, -72], [-1, speaks ? -71 + Math.sin(t * 16) : -72]], 1)
    k.box(-14, -85, 28, 3.4, INK, 1)
    k.box(-8.5, -96, 17, 12, INK, 2)
  })

  if (speaks) {
    const size = Math.min(11, w / 26)
    const lines = ['Joseph!', 'Come in, it is raining.']
    const wide = lines[1].length * size * 0.5 + 18
    const left = Math.min(w - wide - 4, Math.max(4, x - 20))
    const top = Math.max(4, machine.y + 12)
    k.poly([[x + 2, top + size * 3.2], [x + 14, top + size * 3.2], [x + 4, top + size * 3.2 + 9]], INK)
    k.box(left, top, wide, size * 3.3, WHITE, 6, 1.6)
    lines.forEach((line, i) => k.text(line, left + 9, top + size * (1.35 + i * 1.3), size, { font: SANS, weight: i ? 500 : 800 }))
  }

  // White on black: this has already happened.
  k.save(() => {
    ctx.globalCompositeOperation = 'difference'
    ctx.fillStyle = WHITE
    ctx.fillRect(0, 0, w, h)
  })
}
