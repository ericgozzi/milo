// Ink blots. A blot is made from the letters of what you saw: one drop for each letter, and then the paper is folded.
import { INK, WHITE } from './kit.js'

const MOST = 16

// The drops on one half of the sheet, about 34 wide and 76 high around 0, 0: [{ letter, x, y, r }]
export function dropsOf(text) {
  const letters = [...text.toLowerCase()].filter((c) => /[\p{L}\p{N}]/u.test(c)).slice(0, MOST)
  const last = Math.max(1, letters.length - 1)
  const tall = Math.min(68, letters.length * 11) // few drops stay closer together
  return letters.map((letter, i) => {
    const c = letter.codePointAt(0)
    const size = 15 - letters.length * 0.55
    return {
      letter,
      x: 2 + ((c * 11 + i * 5) % 27),
      y: letters.length === 1 ? 0 : -tall / 2 + (tall * i) / last + ((c * 7) % 9) - 4,
      r: size * (0.45 + ((c * 5 + i * 3) % 7) / 11),
    }
  })
}

// Where drops are close together they flow into one another, and into the fold. Returns the outline of the right half.
const CELL = 1.1
const outlines = new Map()
function outlineOf(drops) {
  const key = drops.map((d) => d.letter).join('')
  if (outlines.has(key)) return outlines.get(key)
  const all = drops.flatMap((d) => [d, { ...d, x: -d.x }])
  // More than 1 is ink. The paper is rough, so the edge is too.
  const ink = (x, y) => {
    const [u, v] = [x + Math.sin(y * 0.9 + x * 0.3) * 0.8 + Math.sin(y * 2.3) * 0.35, y + Math.sin(x * 1.1 + y * 0.2) * 0.8]
    let sum = 0
    for (const d of all) sum += (((d.r * 1.12) ** 2) / ((u - d.x) ** 2 + ((v - d.y) * 1.12) ** 2 + 0.01)) ** 1.7
    return sum - 1
  }
  const [columns, rows] = [Math.ceil(44 / CELL), Math.ceil(100 / CELL)]
  const at = (c, r) => [c * CELL, -50 + r * CELL]
  const grid = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: columns + 1 }, (_, c) => ink(...at(c, r))))
  const path = new Path2D()
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const corners = [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]].map(([i, j]) => ({ p: at(i, j), v: grid[j][i] }))
    const shape = corners.flatMap((here, i) => {
      const next = corners[(i + 1) % 4]
      const cut = here.v / (here.v - next.v)
      return [...(here.v > 0 ? [here.p] : []), ...((here.v > 0) !== (next.v > 0) ? [[here.p[0] + (next.p[0] - here.p[0]) * cut, here.p[1] + (next.p[1] - here.p[1]) * cut]] : [])]
    })
    shape.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
    if (shape.length) path.closePath()
  }
  // Splashes
  drops.forEach((d, i) => {
    if (i % 2 === 0) return
    const [x, y, r] = [Math.min(37, d.x + d.r * 1.9 + 2), d.y - 4 + (i % 5) * 1.6, 0.7 + (i % 3) * 0.4]
    path.moveTo(x + r, y)
    path.arc(x, y, r, 0, Math.PI * 2)
  })
  outlines.set(key, path)
  return path
}

// `sides` is [1] for the wet half alone, and [1, -1] after folding. `grow` is how far the ink has run, from 0 to 1.
export function drawInk(k, drops, t, { sides = [1, -1], grow = 1, fill = INK } = {}) {
  if (!drops.length || grow <= 0) return
  const { ctx } = k
  const path = outlineOf(drops)
  const wet = grow * (1 + Math.sin(t * 0.6) * 0.012)
  ctx.fillStyle = fill
  ctx.strokeStyle = fill
  ctx.lineWidth = 0.35 // closes the seams of the grid
  for (const side of sides) {
    ctx.save()
    ctx.scale(side * wet, wet)
    ctx.fill(path)
    ctx.stroke(path)
    ctx.restore()
  }
}

// Before anybody has said what it is
function drawFresh(k, t) {
  const { ctx } = k
  ctx.fillStyle = INK
  ctx.beginPath()
  for (const side of [1, -1]) {
    for (let i = 0; i <= 40; i++) {
      const a = -Math.PI / 2 + (i / 40) * Math.PI
      const r = 10 + 4.2 * Math.sin(a * 3 + t * 0.35) + 3 * Math.sin(a * 7 - t * 0.22) + 1.6 * Math.cos(a * 11 + t * 0.5)
      ctx.lineTo(side * Math.max(0.4, Math.cos(a) * r * 1.15), Math.sin(a) * r * 1.35)
    }
    ctx.closePath()
  }
  ctx.fill()
  for (const side of [1, -1]) k.circle(side * (9 + Math.sin(t * 0.4) * 1.5), 17, 1.5, INK, 0)
}

export const PICTURE = { w: 48, h: 60 }
let shown = { text: null, at: 0 }

// The framed picture on the wall, around 0, 0
export function drawPicture(k, t, text, card = 0) {
  if (shown.text !== text) shown = { text, at: shown.text === null ? -9 : t }
  const age = t - shown.at
  k.at(0, 0, () => {
    k.box(-24, -30, 48, 60, WHITE, 2, 1.4)
    k.box(-19, -25, 38, 50, WHITE, 0, 0.9)
    k.save(() => {
      k.ctx.beginPath()
      k.ctx.rect(-18.5, -24.5, 37, 49)
      k.ctx.clip()
      if (text) k.at(0, 0, () => drawInk(k, dropsOf(text), t, { grow: k.clamp(age / 0.9) ** 0.6 }), 0, 0.52)
      else drawFresh(k, t)
    })
  }, card >= 10 ? 0.06 : 0)
}
