// The machine on its pedestal: a black and white drawing whose parts take on colour while they work.
// It is drawn 190 units wide and 158 high, with the floor at y = 158.
import { BLUE, GREEN, INK, RED, WHITE, YELLOW, mix, wrap } from './kit.js'

export const MACHINE_W = 190
export const MACHINE_H = 158
const PAPER_COLS = 16
const LINE_H = 6.6

export function paperLength(text, shown) {
  let left = shown
  let lines = 0
  for (const line of wrap(text, PAPER_COLS)) {
    if (left > 0) lines++
    left -= line.length + 1
  }
  return Math.min(80, 9 + lines * LINE_H)
}

/* st: { stage, typing, keyCode, dark, rank (0-1), words (0-1), keywords, pronouns, misses, every, weatherWord,
         stored, storing, ticker, paper: { text, shown, length },
         missing: null | 'lamp' | 'gear' | 'tube' | 'antenna' | 'reel', party: everything lights up,
         motion: { turn, energy (0-1), kick (0-1) } } */
export function drawMachine(k, t, st) {
  const { ctx, TAU } = k
  const { turn, energy, kick } = st.motion
  const at = (stage) => (st.party || st.stage === stage) && !st.dark
  const blink = (t * 5) % 2 < 1.2
  const wave = (i, speed = 7) => Math.sin(t * speed - i * 1.1) > 0.2
  const alive = !st.dark
  // Moving parts fade into colour as the machine gets going.
  const heat = (colour) => mix(WHITE, colour, (energy - 0.2) / 0.6)

  // Pipes carry coloured pulses while their part of the machine works.
  const pipe = (points, colour, active) => {
    ctx.lineJoin = 'round'
    k.line(points, 8.4)
    k.line(points, 6, WHITE)
    k.save(() => {
      ctx.lineCap = 'round'
      ctx.setLineDash(active ? [4, 8] : [0.1, 9])
      ctx.lineDashOffset = -(active ? t * 48 : t * 5) * (alive ? 1 : 0)
      k.line(points, active ? 4.4 : 1.3, active ? colour : INK)
    })
  }
  pipe([[29, 100], [29, 133], [66, 133]], RED, at('input') || at('scan'))
  pipe([[163, 100], [163, 133], [124, 133]], YELLOW, at('memory'))
  drawPedestal(k, t, st, heat)

  // The whole body breathes, hops when a step begins, and rattles while it works.
  const rattle = energy > 0.5 ? (energy - 0.5) * 2 : 0
  const squash = 1 + Math.sin(t * 2.1) * 0.006 - Math.sin(kick * Math.PI) * 0.05
  ctx.save()
  ctx.translate(95 + Math.sin(t * 41) * 0.5 * rattle, 112)
  ctx.rotate(Math.sin(t * 13) * 0.007 * rattle)
  ctx.scale(2 - squash, squash)
  ctx.translate(-95, -112)

  // ---- Pipes ----
  pipe([[27, 36], [27, 25], [62, 25]], BLUE, at('reflect'))
  pipe([[128, 25], [148, 25], [148, 36]], GREEN, at('outside'))
  pipe([[20, 52], [3, 52], [3, 86], [20, 86]], BLUE, at('reflect'))
  pipe([[172, 52], [189, 52], [189, 86], [172, 86]], YELLOW, at('memory'))

  // ---- Pistons and steam on top ----
  for (let i = 0; i < 3; i++) {
    const x = 78 + i * 17
    const lift = (0.5 + 0.5 * Math.sin(turn * 2.4 + i * 2.1)) * (2 + energy * 7)
    k.box(x - 1.4, 8 - lift, 2.8, 12 + lift, WHITE, 0, 0.9)
    k.box(x - 5, 5 - lift, 10, 5, heat([RED, YELLOW, BLUE][i]), 2)
    k.box(x - 4, 13, 8, 6, WHITE, 1)
  }
  if (alive) {
    for (let i = 0; i < 6; i++) {
      const p = (t * (0.35 + energy * 0.4) + i / 6) % 1
      const puff = energy * 1.2 - 0.25 - (i % 3) * 0.2
      if (puff <= 0) continue
      ctx.globalAlpha = k.clamp(puff) * (1 - p)
      k.circle(119 + Math.sin(p * 6 + i) * 4, 13 - p * 26, 2 + p * 5, WHITE, 0.8)
    }
    ctx.globalAlpha = 1
  }

  k.at(7, 0, () => {
    // ---- Antenna: sweeps the sky, faster when the line is open ----
    k.line([[151, 34], [157, 16], [163, 34]], 1.4)
    k.line([[153, 28], [161, 28]], 1)
    if (st.missing === 'antenna') k.line([[157, 16], [155 + Math.sin(t * 3), 9], [159 + Math.sin(t * 2.4) * 2, 4]], 1)
    else k.at(157, 15, () => {
      k.path('M-12 -6C-9 6 9 6 12 -6Z', at('outside') ? GREEN : WHITE)
      k.ellipse(0, -6, 12, 2.6, WHITE, 1)
      k.line([[0, -6], [0, -12]], 1.2)
      k.circle(0, -13, 2, at('outside') && blink ? GREEN : WHITE, 1)
      if (at('outside')) {
        for (let i = 0; i < 3; i++) {
          const p = (t * 1.3 + i / 3) % 1
          ctx.beginPath()
          ctx.arc(0, -13, 5 + p * 22, -Math.PI * 0.8, -Math.PI * 0.2)
          ctx.globalAlpha = 1 - p
          ctx.lineWidth = 2.4
          ctx.strokeStyle = GREEN
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      }
    }, Math.sin(at('outside') ? t * 5 : t * 0.7) * (at('outside') ? 0.45 : 0.28))
  })
  // ---- Cabinet ----
  const panel = (x, y, w, h, name, inset = 0) => {
    k.box(x, y, w, h, WHITE, 4, 1.5)
    k.text(name, x + 4.5 + inset, y + 8.5, 5.6)
  }
  panel(14, 32, 50, 37, 'Reflector')
  panel(14, 68, 50, 37, 'Input')
  panel(128, 32, 50, 37, 'Outside', 4)
  panel(128, 68, 50, 37, 'Memory', 4)
  k.box(59, 17, 72, 96, WHITE, 6, 1.8)
  for (const [x, y] of [[63, 21], [127, 21], [63, 109], [127, 109]]) k.circle(x, y, 1.2, WHITE, 0.7)

  k.at(-5, 0, () => {
    // Reflector: vacuum tubes
    for (let i = 0; i < 4; i++) {
      const x = 23 + i * 9
      if (st.missing === 'tube' && i === 1) {
        drawHole(k, x + 3.5, 57, t)
        continue
      }
      const on = alive && (at('reflect') || (st.pronouns > i && (!st.typing || blink)))
      k.box(x, 43, 7, 18, on ? BLUE : WHITE, [3.5, 3.5, 0, 0], 1.1)
      const wobble = on ? Math.sin(t * 30 + i) * 0.7 : 0
      k.line([[x + 2, 60], [x + 2, 52], [x + 3.5 + wobble, 48], [x + 5, 52], [x + 5, 60]], 0.9, on ? WHITE : INK)
      k.box(x - 0.5, 60, 8, 4.5, on ? BLUE : WHITE, 1, 1)
    }

    // Input: last key as an 8-bit register, and a keyboard that plays along
    for (let i = 0; i < 8; i++) k.circle(25 + i * 4.5, 81, 1.5, alive && st.keyCode & (128 >> i) ? INK : WHITE, 0.8)
    for (let i = 0; i < 21; i++) {
      const row = Math.floor(i / 7)
      const down = alive && ((st.typing && st.keyCode % 21 === i) || (at('input') && Math.sin(t * 16 - i * 0.9) > 0.6))
      k.box(23 + (i % 7) * 5.1, 85.5 + row * 4.8 + (down ? 0.8 : 0), 4, 3.6, down ? INK : WHITE, 1, 0.8)
    }
    const space = alive && st.typing && st.keyCode === 32
    k.box(30, 100 + (space ? 0.5 : 0), 21, 2.8, space ? INK : WHITE, 1, 0.8)
  })
  k.at(7, 0, () => {
    // Outside line: miss counter and a running ticker
    for (let i = 0; i < st.every; i++) {
      const on = alive && (at('outside') ? wave(i) : st.misses > i || (st.weatherWord && blink))
      lamp(k, 146 + (i - (st.every - 1) / 2) * 11.5, 48, 4, on, GREEN)
    }
    k.box(129, 56, 36, 9, at('outside') ? GREEN : WHITE, 1.5, 1)
    k.save(() => {
      ctx.beginPath()
      ctx.rect(130, 56, 34, 9)
      ctx.clip()
      const width = st.ticker.length * 3.3 + 18
      const x = 164 - ((t * (at('outside') ? 34 : 11)) % (width + 10))
      for (const dx of [0, width]) k.text(st.ticker, x + dx, 62.6, 5.5, { fill: at('outside') ? WHITE : INK })
    })

    // Memory: tape reels and one cell per stored phrase
    const reel = (at('memory') ? -t * 7 : -turn * 0.8)
    k.line([[138, 92.4], [157, 92.4]], 1.4)
    for (const x of [138, 157]) {
      if (st.missing === 'reel' && x === 138) {
        k.circle(x, 85, 1.8, INK, 0)
        k.line([[x + 12, 91], [x + 4, 92 + Math.sin(t * 2)], [x - 3, 96], [x - 6, 91 + Math.sin(t * 2.6) * 1.5]], 1.2)
        continue
      }
      k.circle(x, 85, 7.4, at('memory') ? YELLOW : WHITE)
      k.at(x, 85, () => {
        for (let i = 0; i < 3; i++) { ctx.rotate(TAU / 3); k.circle(0, -4.1, 1.9, WHITE, 0.8) }
        k.circle(0, 0, 1.2, INK, 0)
      }, reel)
    }
    for (let i = 0; i < 6; i++) {
      const on = alive && (at('memory') ? wave(i, 10) : st.stored > i || (st.storing && st.stored === i && blink))
      k.box(129.5 + i * 6, 96, 5, 5.4, on ? YELLOW : WHITE, 1, 0.9)
    }
  })
  // Dials
  for (const [x, value, name, colour] of [[78, st.rank, 'Rank', RED], [110, st.words, 'Words', INK]]) {
    k.circle(x, 37, 14.5, WHITE, 1.5)
    if (value > 0.02) {
      ctx.beginPath()
      ctx.arc(x, 37, 11.6, (-210 * Math.PI) / 180, ((-210 + 240 * value) * Math.PI) / 180)
      ctx.lineWidth = 2.6
      ctx.strokeStyle = energy > 0.3 ? colour : INK
      ctx.stroke()
    }
    for (let i = 0; i <= 8; i++) k.at(x, 37, () => k.line([[0, -12.8], [0, -10.6]], 0.8), ((-120 + i * 30) * Math.PI) / 180)
    const shiver = alive ? Math.sin(t * 3 + x) * 0.02 + Math.sin(t * 37 + x) * 0.035 * energy : 0
    k.at(x, 37, () => k.poly([[-1.5, 2], [0, -10.4], [1.5, 2]], INK, 0), ((-120 + 240 * value) * Math.PI) / 180 + shiver)
    k.circle(x, 37, 2.2, INK, 0)
    k.text(name, x, 47.6, 4.6, { align: 'center' })
  }

  // Keyword lamps
  k.box(63.5, 55, 60, 13, WHITE, 6.5, 1.3)
  for (let i = 0; i < 6; i++) {
    if (st.missing === 'lamp' && i === 2) {
      drawHole(k, 69.7 + i * 9.55, 61.5, t)
      continue
    }
    const on = alive && st.missing !== 'lamp' && (at('scan') ? wave(i, 12) : st.keywords > i && (!st.typing || blink))
    lamp(k, 69.7 + i * 9.55, 61.5, 3.6, on, RED)
  }

  // Vents open and close, and the print head
  for (let i = 0; i < 4; i++) k.box(64, 91 + i * 4.6, 58, 1.4 + (0.5 + 0.5 * Math.sin(t * 2 + i)) * (0.6 + energy), INK, 0.6, 0)
  k.box(64, 72, 60, 8, INK, 3, 0)
  if (at('output')) k.box(70 + (0.5 + 0.5 * Math.sin(t * 14)) * 42, 73, 6, 3, WHITE, 1, 0)
  ctx.restore()

  drawPaper(k, t, st)
}

function lamp(k, x, y, r, on, colour) {
  k.circle(x, y, r, on ? colour : WHITE, 1.1)
  if (on) k.circle(x - r * 0.3, y - r * 0.35, r * 0.28, WHITE, 0)
  else k.line([[x - r * 0.4, y + r * 0.45], [x - r * 0.4, y - r * 0.1], [x, y + r * 0.2], [x + r * 0.4, y - r * 0.1], [x + r * 0.4, y + r * 0.45]], 0.6)
}

// Where a part used to be: a dark hole with two loose wires and a spark.
function drawHole(k, x, y, t) {
  k.circle(x, y, 3.6, INK, 1.1)
  k.line([[x - 1, y], [x - 2.5, y + 4], [x - 1 + Math.sin(t * 3) * 0.8, y + 8]], 1)
  k.line([[x + 1, y], [x + 2, y + 5], [x + 3.2 + Math.sin(t * 3 + 1) * 0.8, y + 7]], 1)
  if (t % 1.7 < 0.16) k.line([[x - 3, y + 11], [x, y + 8.5], [x + 1, y + 11], [x + 4, y + 8.5]], 0.9)
}

function drawPedestal(k, t, st, heat) {
  const { ctx } = k
  const stuck = st.missing === 'gear'
  // Without the middle wheel the others only twitch.
  const turn = st.motion.turn + (stuck ? Math.max(0, Math.sin(t * 5)) * 0.12 : 0)
  k.box(62, 119, 66, 32, WHITE, 0, 1.5)
  // A glass door, with the clockwork behind it
  k.box(69, 125, 52, 21, WHITE, 3)
  k.save(() => {
    ctx.beginPath()
    ctx.roundRect(69.6, 125.6, 50.8, 19.8, 3)
    ctx.clip()
    k.gear(80, 137, 8.5, 9, turn, heat(YELLOW))
    if (stuck) {
      k.save(() => { ctx.setLineDash([2, 2]); k.circle(94.5, 132.5, 6.4, null, 0.8) })
      k.circle(94.5, 132.5, 1.6, INK, 0)
    } else k.gear(94.5, 132.5, 7, 7, -turn * 9 / 7 + 0.35, heat(RED))
    k.gear(108.5, 138, 8.5, 9, turn + 0.1, heat(BLUE))
  })
  k.box(69, 125, 52, 21, null, 3)
  k.box(48, 112, 94, 8, WHITE, 3, 1.5)
  k.box(55, 144, 80, 6, WHITE, 2, 1.5)
  k.box(45, 149, 100, 9, WHITE, 2, 1.5)
}

// The paper curls over the print head and sways a little as it hangs.
function drawPaper(k, t, { paper: { text, shown, length }, motion, stage }) {
  const { ctx } = k
  const sway = Math.sin(t * 1.4) * 0.018 + (stage === 'output' ? Math.sin(t * 24) * 0.008 : 0)
  k.path('M66 86V79C66 73 74 73 76 73V86Z', INK, 0)
  ctx.save()
  ctx.translate(96, 73)
  ctx.transform(1, 0, sway, 1 - Math.sin(motion.kick * Math.PI) * 0.03, 0, 0)
  ctx.beginPath()
  ctx.moveTo(-27, 0)
  ctx.lineTo(23, 0)
  ctx.quadraticCurveTo(28, 0, 28, 5)
  ctx.lineTo(28, length)
  // Torn edge
  for (let i = 1; i <= 14; i++) ctx.lineTo(28 - i * (55 / 14), length + (i % 2 ? 1.6 : 0))
  ctx.closePath()
  k.paint(WHITE, 1.3)
  ctx.beginPath()
  ctx.rect(-27, 2, 55, Math.max(0, length - 3))
  ctx.clip()
  let left = shown
  wrap(text, PAPER_COLS).forEach((line, i) => {
    if (left > 0) k.text(line.slice(0, left), -23.5, 9.2 + i * LINE_H, 5, { weight: 500 })
    left -= line.length + 1
  })
  ctx.restore()
}
