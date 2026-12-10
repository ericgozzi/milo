// The bookcase in the room, and the close-up of an open book.
import { BOOKS, TITLE } from '../engine/library.js'
import { INK, WHITE } from './kit.js'
import { THINGS } from './things.js'

const SERIF = "'EB Garamond Variable', Georgia, serif"
const SANS = "'Geist Variable', sans-serif"
export const CASE_W = 124
export const CASE_H = 64
const ROWS = 2
const PER_ROW = Math.ceil(BOOKS.length / ROWS)

// Splits a title into lines of at most `width` characters.
function lines(title, width) {
  const out = []
  for (const word of title.split(' ')) {
    if (out.length && `${out.at(-1)} ${word}`.length <= width) out[out.length - 1] += ` ${word}`
    else out.push(word)
  }
  return out
}

// Every book has its own thickness, height and binding.
const SPINES = BOOKS.map((b, i) => {
  const title = lines(b.short ?? b.title, 13)
  return { id: b.id, title, w: 7.4 + title.length * 1.6 + ((i * 7) % 5) * 0.35, h: 21.5 + ((i * 5) % 7) * 0.65, dark: (i * 5 + Math.floor(i / 3)) % 3 === 0, bands: i % 4 }
})

// Draws the bookcase with its bottom left corner at x, y. Returns where each book is.
export function drawCase(k, x, y, size, { hover, open }) {
  const spots = []
  k.at(x, y, () => {
    k.box(0, -CASE_H, CASE_W, CASE_H, WHITE, 1, 1.6)
    k.box(-2, -CASE_H - 3, CASE_W + 4, 4, WHITE, 1, 1.4)
    for (let row = 0; row < ROWS; row++) {
      const floor = -CASE_H + 30 + row * 30
      k.box(3, floor - 27, CASE_W - 6, 27, WHITE, 0, 1)
      const books = SPINES.slice(row * PER_ROW, (row + 1) * PER_ROW)
      const stretch = (CASE_W - 10) / books.reduce((sum, b) => sum + b.w, 0)
      let left = 5
      for (const b of books) {
        const w = b.w * stretch
        const lift = hover === b.id ? 2 : 0
        spots.push({ id: b.id, x: x + left * size, y: y + (floor - 27) * size, w: w * size, h: 27 * size })
        if (open !== b.id) drawSpine(k, left, floor - lift, w, b)
        left += w
      }
    }
  }, 0, size)
  return { x, y: y - (CASE_H + 3) * size, w: CASE_W * size, h: (CASE_H + 3) * size, books: spots }
}

function drawSpine(k, x, floor, w, b) {
  const ink = b.dark ? WHITE : INK
  k.box(x, floor - b.h, w, b.h, b.dark ? INK : WHITE, 0.6, 0.8)
  for (const at of [[1.4], [1.4, 2.4], [], [1.4]][b.bands]) for (const y of [floor - at, floor - b.h + at]) k.line([[x + 0.4, y], [x + w - 0.4, y]], 0.4, ink)
  const longest = Math.max(...b.title.map((l) => l.length))
  const size = Math.min(3, (b.h - 7.5) / (longest * 0.57), (w - 1.2) / b.title.length / 1.05)
  k.at(x + w / 2, floor - b.h / 2, () => {
    b.title.forEach((line, i) => k.text(line, 0, (i - (b.title.length - 1) / 2) * size * 1.08 + size * 0.34, size, { fill: ink, align: 'center', font: SANS, weight: 600 }))
  }, -Math.PI / 2)
}

// The close-up. `age` is the time in seconds since the book was opened.
export function drawReading(k, w, h, t, { book, step, age }) {
  const { ctx } = k
  const b = TITLE[book]
  const open = 1 - (1 - k.clamp(age / 0.55)) ** 3
  const page = Math.min((w - 26) / 2, 118)
  const tall = Math.min(h - 26, page * 1.3)
  const bottom = h - Math.max(10, (h - tall) / 2 - 2)
  ctx.fillStyle = WHITE
  ctx.fillRect(0, 0, w, h)
  // The table it lies on
  for (let i = -20; i <= 20; i++) k.line([[w / 2 + i * 26, h * 0.72], [w / 2 + i * 48, h]], 0.5)
  k.line([[0, h * 0.72], [w, h * 0.72]])

  k.at(w / 2 - (1 - open) * page * 0.5, bottom, () => {
    const sheet = (side, width, fill = WHITE) => {
      k.path(`M0 0C${side * width * 0.25} -5 ${side * width * 0.7} -6 ${side * width} -3V${-tall}C${side * width * 0.7} ${-tall - 4} ${side * width * 0.25} ${-tall - 3} 0 ${-tall + 2}Z`, fill, 1.4)
    }
    // Cover and the edges of the pages
    k.poly([[page + 5, 4], [0, 6], [0, -tall], [page + 5, -tall - 3]], INK)
    if (open > 0.5) k.poly([[-page - 5, 4], [0, 6], [0, -tall], [-page - 5, -tall - 3]], INK)
    for (const d of [3, 1.5]) { sheet(1, page + d); if (open > 0.5) sheet(-1, page + d) }
    sheet(1, page)

    // Right page: a picture that moves
    k.at(page * 0.51, -tall * 0.53, () => draw(k, b.art, t, step), 0, page / 100)

    // Left page, or the cover while it swings open
    const swing = Math.cos(open * Math.PI)
    if (swing > 0) k.at(0, 0, () => sheet(1, page + 5, INK), 0, Math.max(0.01, swing), 1)
    else {
      k.at(0, 0, () => sheet(1, page), 0, swing, 1)
      k.at(-page * 0.51, 0, () => {
        const title = lines(b.title, 14)
        const longest = Math.max(...title.map((l) => l.length))
        const size = Math.min(16, (page * 0.82) / (longest * 0.47))
        const top = -tall * 0.56 - (title.length * size) / 2
        title.forEach((line, i) => k.text(line, 0, top + (i + 0.8) * size * 1.02, size, { align: 'center', font: SERIF, weight: 600 }))
        const under = top + title.length * size * 1.02 + 8
        k.line([[-12, under], [12, under]], 0.8)
        k.text(b.author, 0, under + 13, Math.min(8, (page * 0.82) / (b.author.length * 0.46)), { align: 'center', font: SERIF, weight: 500 })
        k.text(String(b.year), 0, -11, 7, { align: 'center', font: SERIF, weight: 500 })
      }, 0, -swing, 1)
    }
  })
}

// ---- Pictures ---- about 80 wide and 100 high, around 0, 0.
const waves = (k, t, y, rows = 4, wide = 38) => {
  for (let r = 0; r < rows; r++) k.line(Array.from({ length: 20 }, (_, i) => [-wide + (i * wide * 2) / 19, y + r * 7 + Math.sin(t * 2 + i * 0.9 + r) * 1.6]), 1)
}
const ART = {
  water(k, t, step) {
    const biting = step === 'bite'
    const dip = biting ? 6 + Math.sin(t * 18) * 1.5 : Math.sin(t * 2.2) * 1.4
    k.line([[38, -46], [10, -34], [0, -14 + dip]], 0.8)
    k.save(() => {
      k.ctx.beginPath()
      k.ctx.rect(-40, -50, 80, 49.5)
      k.ctx.clip()
      k.circle(0, -5 + dip, 5.5, WHITE)
      k.line([[-5.5, -5 + dip], [5.5, -5 + dip]])
      k.line([[0, -10.5 + dip], [0, -16 + dip]], 1.6)
    })
    waves(k, t, 1, 6)
    const p = (t * (biting ? 0.9 : 0.22)) % 1
    if (step !== 'wait') k.at(-26 + p * 52, 22 + Math.sin(p * 9) * 5, () => THINGS.fish(k), 0, -1.2, 1.2)
  },
  bolt(k, t, step) {
    // Somebody is lying on a table, and opens his eyes.
    for (let i = 0; i < 9; i++) k.line([[-38 + i * 9.5, -46], [-42 + i * 9.5, -30]], 0.6)
    if (t % 3 < 0.5 && Math.sin(t * 50) > -0.3) k.path('M4 -48L-12 -22H-2L-9 -2L14 -30H3L12 -48Z', WHITE, 1.6)
    k.box(-24, -4, 48, 46, INK, [12, 12, 4, 4])
    k.box(-28, -8, 56, 11, INK, 3)
    const wide = step === 'name' ? 4.4 : step === 'done' ? 3.4 : 2.2 + Math.sin(t * 0.8) * 0.6
    for (const x of [-10, 10]) { k.ellipse(x, 15, 5.5, t % 4.4 < 0.14 ? 0.4 : wide, WHITE, 0); k.circle(x, 15, 1.4, INK, 0) }
    k.line(step === 'done' ? [[-7, 30], [0, 32.5], [7, 30]] : [[-7, 31], [7, 31]], 1.4, WHITE)
    for (let i = 0; i < 4; i++) k.line([[14 + i * 2, 1 + i * 3], [19 + i * 2, -1 + i * 3]], 1, WHITE)
  },
  grin(k, t, step) {
    k.path('M-40 12C-20 6 10 14 40 4V11C12 20 -18 13 -40 20Z', WHITE)
    k.line([[-30, 12], [-34, -10], [-40, -20]], 1.4)
    for (const [x, y] of [[-36, -22], [-28, -30], [34, -16], [26, -30]]) k.circle(x, y + Math.sin(t + x) * 1.5, 9, WHITE, 1)
    const there = { way: 1, riddle: 0.45 + Math.sin(t * 1.2) * 0.25, done: 0 }[step] ?? 0.5 + Math.sin(t * 0.7) * 0.5
    k.save(() => {
      k.ctx.globalAlpha = k.clamp(there)
      k.path('M-17 -14L-15 -34L-5 -25H5L15 -34L17 -14C17 12 -17 12 -17 -14Z', WHITE, 1.4)
      for (const x of [-7, 7]) { k.circle(x, -14, 3.4, WHITE); k.circle(x + Math.sin(t) * 1.4, -14, 1.3, INK, 0) }
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.line([[s * 15, -24 + i * 5], [s * 10.5, -23 + i * 5]], 1.2)
      k.line([[16, 4], [30, 16], [26, 34 + Math.sin(t * 2) * 3]], 4)
    })
    if (step !== 'done') k.at(0, -3, () => THINGS.grin(k), 0, 1.15)
  },
  tea(k, t, step) {
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.3 + i / 3) % 1
      k.ctx.globalAlpha = 1 - p
      k.line(Array.from({ length: 9 }, (_, j) => [-14 + i * 11 + Math.sin(j * 0.9 + t * 2 + i) * 2.6, -6 - p * 14 - j * 3]), 1.2)
    }
    k.ctx.globalAlpha = 1
    k.path('M18 2C34 -2 32 20 14 18', null, 3)
    k.path('M-26 -2H20C20 14 12 25 -3 25C-18 25 -26 14 -26 -2Z', WHITE, 1.4)
    k.ellipse(-3, -2, 23, 4, WHITE)
    k.ellipse(-3, 28, 32, 4.5, WHITE)
    if (step !== 'done') k.at(26, 34, () => THINGS.cake(k), 0.2, 1.2)
  },
  whale(k, t) {
    k.at(0, Math.sin(t) * 3, () => {
      k.path('M-34 6C-30 -18 12 -20 22 0C26 -2 30 -8 28 -16C34 -14 36 -12 36 -12C38 -16 42 -16 42 -16C40 0 30 14 14 16C-10 20 -34 18 -34 6Z', INK)
      k.circle(-22, 2, 1.6, WHITE, 0)
      const p = 3 + Math.sin(t * 3) * 2
      k.line([[-16, -17], [-16, -26 - p], [-23, -31 - p]], 1.2)
      k.line([[-16, -26 - p], [-9, -31 - p]], 1.2)
    })
    waves(k, t, 16)
  },
  bat(k, t) {
    k.circle(14, -20, 17, WHITE)
    for (let i = 0; i < 3; i++) k.at(-14 + i * 16, 4 + i * 11 + Math.sin(t * 2 + i) * 4, () => { const f = Math.sin(t * 9 + i) * 5; k.path(`M0 2C-6 -4 -12 ${-8 - f} -20 ${-4 - f}C-15 0 -15 4 -11 5C-7 3 -3 6 0 10C3 6 7 3 11 5C15 4 15 0 20 ${-4 - f}C12 ${-8 - f} 6 -4 0 2Z`, INK) }, 0, 0.9 - i * 0.2)
  },
  ring(k, t) {
    k.circle(0, 12, 19, WHITE, 5)
    k.circle(0, 12, 16, null, 0.8)
    k.poly([[-9, -14], [-5, -22], [5, -22], [9, -14], [0, -5]], WHITE)
    for (let i = 0; i < 6; i++) k.at(0, -15, () => k.line([[0, -14], [0, -18 - Math.sin(t * 4 + i) * 3]], 1), -1.2 + i * 0.48)
  },
  lens(k, t) {
    const x = Math.sin(t * 0.8) * 14
    for (let i = 0; i < 5; i++) for (const d of [[0, 0, 2.6], [-3, -4, 1.1], [0, -5, 1.1], [3, -4, 1.1]]) k.circle(-30 + i * 15 + d[0], 10 + (i % 2) * 12 + d[1], d[2], INK, 0)
    k.line([[x + 14, 12], [x + 30, 36]], 6)
    k.circle(x, -4, 20, null, 4)
  },
  mill(k, t) {
    k.poly([[-12, 42], [12, 42], [8, -6], [-8, -6]], WHITE)
    k.path('M-9 -6C-8 -18 8 -18 9 -6Z', WHITE)
    for (let i = 0; i < 4; i++) k.at(0, -8, () => { k.box(0, -36, 8, 30, WHITE); k.line([[0, 0], [0, -36]], 1.6); for (let j = 0; j < 4; j++) k.line([[0, -12 - j * 7], [8, -12 - j * 7]], 0.6) }, t * 0.5 + i * Math.PI / 2)
    k.line([[-40, 42], [40, 42]])
  },
  tree(k, t) {
    for (const [x, s] of [[-22, 0.8], [18, 1], [-2, 1.25]]) k.at(x, 22, () => { k.box(-2, 0, 4, 10, INK); for (let i = 0; i < 3; i++) k.poly([[-14 + i * 3, -i * 13], [14 - i * 3, -i * 13], [0, -20 - i * 13]], WHITE) }, Math.sin(t * 0.8 + x) * 0.03, s)
    waves(k, t, 36, 2)
  },
  crown(k, t) {
    k.at(0, 0, () => { k.path('M-28 18L-32 -14L-14 0L0 -24L14 0L32 -14L28 18Z', WHITE, 1.6); k.box(-28, 18, 56, 9, WHITE); for (const x of [-32, 0, 32]) k.circle(x, x ? -16 : -27, 3.4, INK) }, Math.sin(t) * 0.05)
  },
  ship(k, t) {
    k.at(0, Math.sin(t * 1.4) * 2, () => {
      k.line([[0, 18], [0, -36]], 2)
      k.path('M2 -30C22 -26 24 -6 18 2H2Z', WHITE)
      k.path('M-2 -24C-18 -20 -20 -8 -16 2H-2Z', WHITE)
      k.poly([[0, -36], [13, -32], [0, -28]], INK)
      k.path('M-28 8H30L20 24H-20Z', INK)
    }, Math.sin(t * 1.1) * 0.07)
    waves(k, t, 22, 3)
  },
  stairs(k, t) {
    for (let i = 6; i >= 0; i--) k.ellipse(0, -22 + i * 9, 38 - i * 5, 8 - i * 0.8, i === 6 ? INK : WHITE, 1.2)
    const p = (t * 0.1) % 1
    k.circle(Math.cos(p * 20) * (34 - p * 28), -26 + p * 52, 2.4, INK, 0)
  },
  skull(k, t) {
    k.path('M-22 -8C-22 -40 22 -40 22 -8C22 4 14 6 13 14H-13C-14 6 -22 4 -22 -8Z', WHITE, 1.6)
    for (const x of [-9, 9]) k.ellipse(x, -6, 5.5, 6.5, INK)
    k.poly([[0, 2], [-3, 8], [3, 8]], INK)
    k.at(0, 16 + Math.max(0, Math.sin(t * 2)) * 4, () => { k.box(-12, 0, 24, 9, WHITE, 3); for (let i = -2; i < 3; i++) k.line([[i * 4.4, 0], [i * 4.4, 5]], 0.9) })
  },
  eye(k, t) {
    const x = Math.sin(t * 0.7) * 8
    k.path('M-38 0C-20 -26 20 -26 38 0C20 26 -20 26 -38 0Z', WHITE, 1.6)
    k.circle(x, 0, 14, INK)
    k.circle(x + 4, -5, 3.6, WHITE, 0)
    for (let i = 0; i < 7; i++) k.at(0, 26, () => k.line([[0, -52], [0, -60]], 1.2), -0.72 + i * 0.24)
  },
  clock(k, t) {
    k.circle(0, 0, 34, WHITE, 1.8)
    for (let i = 0; i < 12; i++) k.at(0, 0, () => k.line([[0, -30], [0, -25]], 1.4), i * Math.PI / 6)
    k.at(0, 0, () => k.line([[0, 4], [0, -15]], 3), -t * 0.5)
    k.at(0, 0, () => k.line([[0, 5], [0, -24]], 1.8), -t * 6)
  },
  island(k, t) {
    k.path('M-24 18C-14 4 14 4 24 18Z', WHITE)
    k.path('M0 10C4 -6 2 -16 6 -24', null, 3)
    for (let i = 0; i < 5; i++) k.at(6, -24, () => k.path('M0 0C8 -8 18 -6 22 4C14 0 8 0 0 0Z', WHITE), -2.8 + i * 0.8 + Math.sin(t + i) * 0.05)
    for (let i = 0; i < 4; i++) k.line([[-14 + i * 2.4, 10], [-14 + i * 2.4, 15]], 0.8)
    waves(k, t, 20)
  },
  squid(k, t) {
    k.path('M-13 -8C-15 -44 15 -44 13 -8Z', WHITE, 1.5)
    for (const x of [-6, 6]) { k.circle(x, -12, 4, WHITE); k.circle(x + Math.sin(t), -12, 1.7, INK, 0) }
    for (let i = 0; i < 6; i++) k.line(Array.from({ length: 10 }, (_, j) => [-12 + i * 4.8 + (i - 2.5) * j * 0.9 + Math.sin(t * 2.4 + j * 0.7 + i) * j * 0.6, -8 + j * 5]), 2)
  },
  pot(k, t) {
    for (let i = 0; i < 4; i++) { const p = (t * 0.5 + i / 4) % 1; k.circle(-12 + i * 8, -14 - p * 26, 2 + p * 4, WHITE, 0.9) }
    k.at(0, -10 - Math.abs(Math.sin(t * 5)) * 2, () => { k.box(-27, -4, 54, 5, WHITE, 2); k.circle(0, -6, 2.4, INK) })
    k.path('M-24 -6H24V18C24 26 -24 26 -24 18Z', WHITE, 1.5)
    for (const s of [-1, 1]) k.line([[s * 24, 2], [s * 32, 2], [s * 32, 8], [s * 24, 8]], 1.6)
  },
  finch(k, t) {
    const hop = Math.abs(Math.sin(t * 2.6)) * 4
    k.line([[-38, 22], [38, 18]], 2.4)
    k.at(0, 20 - hop, () => { k.line([[-3, 0], [-3, -8]], 1.2); k.line([[4, 0], [4, -8]], 1.2); k.path('M-34 -4L-14 -16C-12 -34 14 -38 16 -24L28 -20L15 -15C12 -2 -8 -2 -14 -10Z', WHITE, 1.5); k.circle(9, -25, 1.8, INK, 0); k.path('M-14 -14C-4 -20 4 -16 4 -10', null, 1) })
  },
  heart(k, t) { k.at(0, 0, () => k.path('M0 26C-40 -2 -26 -32 0 -14C26 -32 40 -2 0 26Z', WHITE, 1.8), 0, 1 + Math.max(0, Math.sin(t * 5)) * 0.07) },
  storm(k, t) {
    k.box(-22, -34, 44, 64, WHITE, 1, 2)
    k.line([[0, -34], [0, 30]], 2)
    k.line([[-22, -4], [22, -4]], 2)
    for (let i = 0; i < 12; i++) { const p = (t * 1.6 + i * 0.37) % 1; k.line([[-38 + ((i * 23) % 76) - p * 8, -42 + p * 80], [-41 + ((i * 23) % 76) - p * 8, -34 + p * 80]], 0.9) }
    if (t % 6 < 2) for (let i = 0; i < 4; i++) k.line([[6 + i * 3, 12], [6 + i * 3, 22]], 2.2)
  },
  bust(k, t) {
    k.path('M-13 -16C-13 -40 15 -40 14 -16C14 -4 8 0 7 6C20 10 24 18 24 28H-24C-24 18 -18 10 -7 6C-8 0 -13 -4 -13 -16Z', WHITE, 1.6)
    for (let i = 0; i < 7; i++) k.circle(-12 + i * 4.2, -32 - Math.sin(i * 0.52) * 4, 3.4, WHITE, 0.9)
    for (const x of [-5, 6]) k.line([[x - 2.5, t % 5 < 2.5 ? -18 : -17], [x + 2.5, t % 5 < 2.5 ? -18 : -17]], 1.4)
    k.line([[-3, -4], [4, -4]], 1.2)
    k.box(-28, 28, 56, 8, WHITE)
  },
  house(k, t) {
    k.box(-22, -6, 44, 36, WHITE, 0, 1.5)
    k.poly([[-30, -4], [30, -4], [0, -34]], WHITE, 1.5)
    for (let i = 0; i < 6; i++) k.circle(-25 + i * 10, -5, 4, WHITE, 1)
    k.box(-6, 10, 12, 20, INK, [6, 6, 0, 0])
    if (t % 5 < 3) for (const x of [-2, 2]) k.circle(x, 18, 1, WHITE, 0)
    for (const x of [-15, 15]) k.circle(x, 8, 4, WHITE)
  },
  paw(k, t) {
    for (let i = 0; i < 4; i++) {
      k.ctx.globalAlpha = k.clamp(2 - Math.abs(((t * 1.2) % 6) - i - 1) * 0.7)
      k.at(i % 2 ? 12 : -12, 34 - i * 22, () => { k.ellipse(0, 2, 6, 5, INK, 0); for (let j = 0; j < 4; j++) k.circle(-6 + j * 4, -6 - (j % 3 ? 2 : 0), 2, INK, 0) })
    }
    k.ctx.globalAlpha = 1
  },
  bottle(k, t) {
    k.path('M-7 -36H7V-14L24 24C26 32 -26 32 -24 24L-7 -14Z', WHITE, 1.6)
    k.path(`M-17 ${8 + Math.sin(t * 2)}C-6 ${4 + Math.sin(t * 3) * 2} 6 12 17 ${8 - Math.sin(t * 2)}L24 24C26 32 -26 32 -24 24Z`, INK, 0)
    for (let i = 0; i < 4; i++) { const p = (t * 0.6 + i / 4) % 1; k.circle(-8 + i * 5, 24 - p * 44, 1 + p * 2, WHITE, 0.9) }
  },
}
export const draw = (k, art, t, step) => ART[art](k, t, step)
