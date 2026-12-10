// A book's thinking system: a landscape that unfolds out of the paper. Every time you spoke, you came to a new card.
// If the book heard what it was listening for, the path climbs to the next page. If not, it makes a loop.
import { INK, WHITE, wrap } from '../scene/kit.js'
import { PAGES } from '../engine/book.js'
import { TITLE } from '../engine/library.js'
import { draw as picture } from '../scene/book.js'
import { THINGS } from '../scene/things.js'

const SERIF = "'EB Garamond Variable', serif"
const ROMAN = ['I', 'II', 'III', 'IV', 'V']
const pageOf = ({ quest, from }) => (quest ? PAGES[quest].indexOf(from) : 0)
const quote = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

export function steps({ entries }) {
  if (!entries.length) return [{ id: 'shut', title: 'The first page', text: 'Nobody has spoken to this book yet. The paper is still flat.' }]
  return entries.map((e, i) => {
    const { from, to, listens, known, quest } = e.thought
    const said = e.input === null ? 'You were quiet.' : `You said: “${quote(e.input, 90)}”.`
    const heard = !quest
      ? known ? `It heard “${known}”, and it knows something about that.` : 'It did not hear one, so it read the next line of its own. It goes round in a circle, like most books.'
      : from === 'done' ? 'It has given you everything that it had.'
        : from === to ? 'That was not it. You are still on the same page.'
          : 'It heard it, and turned the page.'
    return { id: String(i), title: quest ? `Page ${ROMAN[pageOf(e.thought)]}` : `Line ${i + 1}`, text: `${said} The book was listening for ${listens}. ${heard}`, said: e.text }
  })
}

// A card with the book's picture on it, standing on its lower edge at 0, 0. `up` is how far it has unfolded.
function card(k, t, { art, step, number, up, size }) {
  if (up < 0.02) return
  k.at(0, 0, () => {
    k.poly([[-40, 0], [-40, -78], [40, -78], [40, 0]], WHITE, 1.4)
    k.box(-36, -74, 72, 70, WHITE, 0, 0.6)
    k.save(() => {
      k.ctx.beginPath()
      k.ctx.rect(-36, -74, 72, 70)
      k.ctx.clip()
      k.at(0, -38, () => picture(k, art, t, step), 0, 0.68)
    })
    k.circle(0, -78, 7, WHITE, 1.2)
    k.text(number, 0, -75.6, 7.5, { align: 'center', font: SERIF })
  }, 0, size, size * up)
  // Its flaps
  for (const d of [-1, 1]) k.poly([[d * 40 * size, 0], [d * 40 * size, -14 * size * up], [d * 52 * size, 5]], WHITE, 1)
}

function caption(k, x, y, text, width) {
  const lines = wrap(text, width).slice(0, 2)
  const wide = Math.max(...lines.map((l) => l.length)) * 3.7 + 8
  k.box(x - wide / 2, y - 8, wide, lines.length * 8 + 4, WHITE, 2, 0.8)
  lines.forEach((line, i) => k.text(line, x, y + i * 8, 8, { align: 'center', font: SERIF, weight: 500 }))
}

// Paper hills, one fold behind the other
function hills(k, w, h, shift) {
  for (const [base, tall, wide, speed] of [[h * 0.5, 46, 92, 0.18], [h * 0.66, 34, 70, 0.4]]) {
    const move = shift * speed
    for (let i = Math.floor(move / wide) - 1; (i - 1) * wide < move + w; i++) {
      const x = i * wide - move
      const top = base - tall * (0.6 + ((i * 7) % 5 + 5) % 5 / 8)
      k.poly([[x - wide * 0.7, h], [x, top], [x + wide * 0.7, h]], WHITE, 1)
      k.line([[x, top], [x + wide * 0.12, h]], 0.6)
    }
  }
}

const exchange = (e) => (e.input === null ? '(silence)' : `“${quote(e.input, 52)}”`)

// Books without a secret only have a roundabout.
function carousel(k, w, h, t, { entries, pos, art }) {
  const [cx, cy, r] = [w / 2, h * 0.6, Math.min(w * 0.36, 130)]
  hills(k, w, h, pos * 30)
  k.ellipse(cx, cy + 8, r + 46, (r + 46) * 0.32, WHITE, 1.4)
  k.ellipse(cx, cy + 8, r, r * 0.28, WHITE, 0.8)
  k.line([[cx, cy + 8], [cx, cy - 84]], 2)
  k.poly([[cx, cy - 84], [cx + 16, cy - 79 + Math.sin(t * 3)], [cx, cy - 74]], INK)
  const round = entries.map((e, i) => ({ e, i, a: (i - pos) * (k.TAU / 5) })).filter(({ i }) => Math.abs(i - pos) < 2.6).sort((a, b) => Math.cos(a.a) - Math.cos(b.a))
  const spots = []
  for (const { e, i, a } of round) {
    const near = (Math.cos(a) + 1) / 2
    const [x, y, size] = [cx + Math.sin(a) * r, cy + 8 + Math.cos(a) * r * 0.28, 0.5 + near * 0.5]
    k.at(x, y, () => card(k, t, { art, step: e.thought.from, number: String(i + 1), up: 0.35 + near * 0.65, size }))
    if (near > 0.9) caption(k, x, y + 12, exchange(e), 34)
    spots.unshift({ x: x - 40 * size, y: y - 84 * size, w: 80 * size, h: 90 * size, step: i })
  }
  return spots
}

export function draw(k, w, h, t, { entries, pos, book }) {
  const { art } = TITLE[book]
  const { ctx } = k
  k.box(0, 0, w, h, WHITE, 0, 0)
  if (entries.length && !entries[0].thought.quest) return carousel(k, w, h, t, { entries, pos, art })

  const pitch = 116
  const left = pos * pitch - w / 2
  const last = entries.at(-1)
  const pages = last ? PAGES[last.thought.quest] : []
  const reached = last ? pages.indexOf(last.thought.to) : 0
  const rise = Math.min(14, (h - 150) / 4)
  const ground = (page) => h - 30 - page * rise
  hills(k, w, h, left)

  // The path: it climbs between two pages, and loops where nothing happened.
  const stops = entries.map((e, i) => ({ x: i * pitch, y: ground(pageOf(e.thought)), e }))
  const road = (points, dashed) => {
    ctx.save()
    if (dashed) ctx.setLineDash([3, 5])
    ctx.beginPath()
    ctx.moveTo(points[0].x - pitch, points[0].y)
    for (const p of points) {
      ctx.bezierCurveTo(p.x - pitch / 2, p.y, p.x - pitch / 2, p.y, p.x, p.y)
      const stayed = p.e && p.e.thought.from === p.e.thought.to && p.e.thought.from !== 'done'
      if (stayed) {
        ctx.bezierCurveTo(p.x + 70, p.y, p.x + 78, p.y - 30, p.x + 56, p.y - 30)
        ctx.bezierCurveTo(p.x + 34, p.y - 30, p.x + 42, p.y, p.x + 70, p.y)
      }
    }
    ctx.lineWidth = dashed ? 1.2 : 6
    ctx.strokeStyle = INK
    ctx.stroke()
    if (!dashed) { ctx.lineWidth = 3.6; ctx.strokeStyle = WHITE; ctx.stroke() }
    ctx.restore()
  }
  const spots = []
  k.at(-left, 0, () => {
    // Pages that nobody has turned yet are dark, and folded.
    const rest = pages.slice(reached + (last && last.thought.to === last.thought.from ? 1 : 0)).map((_, i) => ({ x: (entries.length + i) * pitch, y: ground(reached + i) })).slice(0, last?.thought.to === 'done' ? 0 : undefined)
    if (rest.length) road([...stops.slice(-1).map(({ x, y }) => ({ x, y })), ...rest], true)
    if (stops.length) road(stops)
    for (const { x, y } of rest) {
      k.poly([[x - 34, y], [x, y - 34], [x + 34, y]], INK)
      k.poly([[x, y - 34], [x + 8, y], [x + 34, y]], WHITE, 1)
      k.text('?', x - 8, y - 5, 18, { align: 'center', font: SERIF, fill: WHITE })
    }
    stops.forEach(({ x, y, e }, i) => {
      const near = k.clamp(1.15 - Math.abs(i - pos))
      const size = Math.min(1.1, (y - 30) / 86)
      k.at(x, y, () => {
        card(k, t, { art, step: e.thought.from, number: ROMAN[pageOf(e.thought)], up: Math.max(0.14, near), size })
        if (near > 0.7) caption(k, 0, 13, exchange(e), 30)
        if (e.thought.gives && near > 0.5) k.at(0, -78 * size - 19 + Math.sin(t * 2) * 2, () => THINGS[e.thought.gives](k), 0, 1.5)
      })
      spots.push({ x: x - left - pitch / 2, y: 0, w: pitch, h, step: i })
    })
    if (!entries.length) k.at(0, ground(0), () => card(k, t, { art, step: null, number: 'I', up: 0.2, size: 1 }))
  })
  return spots
}
