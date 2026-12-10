// Everything that Mi-Lo has ever printed is on one long strip. It hangs from the print head, slides over the edge of
// the pedestal, and collects on the floor. In the coordinates of the machine; the print head is at 96, 73.
import { INK, WHITE, wrap } from './kit.js'

const COLS = 16
const LINE_H = 6.6
const HEAD = 9 // blank paper before each answer
const [LOW, HIGH] = [34, 62] // how far the strip hangs down in front
const RIBBON = 78 // the length of the way to the floor
const LOOP = 13 // so much paper makes one fold of the heap
const MOST = 260
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const noise = (n) => { const v = Math.sin(n * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v) }

const measured = new Map()
// The height of one answer, once it has been printed
export function heightOf(text) {
  if (!measured.has(text)) measured.set(text, HEAD + wrap(text, COLS).length * LINE_H)
  return measured.get(text)
}
// The height of the answer that is being printed
export function printed(text, shown) {
  if (!text || !shown) return 0
  let left = shown
  let lines = 0
  for (const line of wrap(text, COLS)) {
    if (left > 0) lines++
    left -= line.length + 1
  }
  return HEAD + lines * LINE_H
}
export const foldsOf = (length, hang) => clamp((length - hang - RIBBON) / LOOP, 0, MOST)
export const hangOf = (height) => clamp(height, LOW, HIGH)

/* paper: { text, shown, height: of the current answer so far, older: the answers before it, newest first,
            before: their height, hang } */
export function drawPaper(k, t, { text, shown, height, older, before, hang }, { kick, printing }) {
  const { ctx } = k
  const total = Math.max(6, height + before)
  const over = total - hang
  const bottom = Math.min(total, hang)
  const sway = over > 0 ? 0 : Math.sin(t * 1.4) * 0.018 + (printing ? Math.sin(t * 24) * 0.008 : 0)

  if (over > RIBBON) drawHeap(k, foldsOf(total, hang))
  if (over > 0) drawRibbon(k, t, hang, clamp(over / RIBBON), total)

  k.path('M66 86V79C66 73 74 73 76 73V86Z', INK, 0)
  ctx.save()
  ctx.translate(96, 73)
  ctx.transform(1, 0, sway, 1 - Math.sin(kick * Math.PI) * 0.03, 0, 0)
  const sheet = () => {
    ctx.beginPath()
    ctx.moveTo(-27, bottom)
    ctx.lineTo(-27, 0)
    ctx.lineTo(23, 0)
    ctx.quadraticCurveTo(28, 0, 28, 5)
    ctx.lineTo(28, bottom)
  }
  sheet()
  if (over <= 0) for (let i = 1; i <= 14; i++) ctx.lineTo(28 - i * (55 / 14), bottom + (i % 2 ? 1.6 : 0)) // torn
  k.paint(WHITE, 1.3)
  ctx.beginPath()
  ctx.rect(-27, 2, 55, Math.max(0, bottom - 2.5))
  ctx.clip()
  let left = shown
  if (text) wrap(text, COLS).forEach((line, i) => {
    if (left > 0) k.text(line.slice(0, left), -23.5, 9.2 + i * LINE_H, 5, { weight: 500 })
    left -= line.length + 1
  })
  let y = height
  for (const old of older) {
    if (y > bottom) break
    if (y > 3) k.save(() => { ctx.setLineDash([2, 2]); k.line([[-27, y + 1.5], [28, y + 1.5]], 0.6) })
    wrap(old, COLS).forEach((line, i) => k.text(line, -23.5, y + 9.2 + i * LINE_H, 5, { weight: 500 }))
    y += heightOf(old)
  }
  ctx.restore()
}

// From the front of the machine, round to the side, and down
function drawRibbon(k, t, hang, much, total) {
  const { ctx } = k
  const top = 73 + hang
  const low = (y) => Math.min(152, y)
  const points = [[96.5, top - 1], [98, low(top + 20)], [146, low(top - 4)], [154 + Math.sin(t * 1.1) * 0.8, 154]]
  const on = (s) => {
    const u = 1 - s
    const b = [u * u * u, 3 * u * u * s, 3 * u * s * s, s * s * s]
    const d = [-3 * u * u, 3 * u * u - 6 * u * s, 6 * u * s - 3 * s * s, 3 * s * s]
    const sum = (w, i) => w.reduce((n, v, j) => n + v * points[j][i], 0)
    const [dx, dy] = [sum(d, 0), sum(d, 1)]
    const long = Math.hypot(dx, dy) || 1
    return { x: sum(b, 0), y: sum(b, 1), nx: -dy / long, ny: dx / long, half: 8 + 19.5 * (1 - s) ** 2.6 }
  }
  const N = 22
  const way = Array.from({ length: N + 1 }, (_, i) => on((i / N) * much))
  ctx.beginPath()
  for (const q of way) ctx.lineTo(q.x + q.nx * q.half, q.y + q.ny * q.half)
  for (const q of way.toReversed()) ctx.lineTo(q.x - q.nx * q.half, q.y - q.ny * q.half)
  ctx.closePath()
  k.paint(WHITE, 1.3)
  // Too far away to read, but they are the same lines, and they move on with the paper.
  const row = total / LINE_H
  for (let i = 0; i < RIBBON / LINE_H; i++) {
    const s = (i + (row % 1)) / (RIBBON / LINE_H)
    if (s > much - 0.04 || s < 0.06) continue
    const q = on(s)
    const n = noise(Math.floor(row) - i)
    if (n < 0.14) continue
    const [a, b] = [q.half * 0.72, q.half * (0.6 - n * 1.15)]
    k.line([[q.x + q.nx * a, q.y + q.ny * a], [q.x + q.nx * b, q.y + q.ny * b]], 0.9)
  }
}

const SHAPES = [
  // Loops of paper, seen from the side: an outline, and the fold inside it
  ['M-11 0C-12 -6 -4 -7 2 -5C8 -3 12 -5 11 0C10 3 3 1 -2 1.5C-7 2 -10 3 -11 0Z', 'M-8 -1C-4 -4 3 -2 8 -1'],
  ['M-10 1C-13 -5 -6 -8 0 -6C5 -4 6 -7 10 -5C13 -3 10 2 5 1.5C0 1 -6 4 -10 1Z', 'M-7 -2C-3 -5 2 -1 7 -2.5'],
  ['M-12 0L-9 -5C-3 -8 4 -3 10 -6L12 -1C5 3 -3 -1 -12 0Z', 'M-8 -2.5C-2 -5 4 -1 9 -3'],
]
// Each fold has its place, which never changes: the heap only gets higher and wider.
function drawHeap(k, folds) {
  for (let i = 0; i < folds; i++) {
    const spread = 5 + 2.5 * Math.sqrt(i)
    const side = noise(i * 3.3) + noise(i * 7.1 + 2) - 1 // mostly in the middle
    const x = 157 + side * spread * 1.6
    const y = 156 - 2.3 * Math.sqrt(i) * Math.exp(-((side * 1.9) ** 2)) - noise(i + 0.5)
    const grown = Math.min(1, folds - i)
    const [shape, fold] = SHAPES[i % 3]
    k.at(x, y, () => { k.path(shape, WHITE, 0.95); k.path(fold, null, 0.6) }, (noise(i * 5.9) - 0.5) * 0.9, (noise(i * 2.3) < 0.5 ? -1 : 1) * grown, grown)
  }
}
