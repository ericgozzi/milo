// The cat's thinking system: a dark house under water, in section, with fish on the walls and around it.
// Your message runs through it as a mouse, in the order in which he really checks things. He wakes up in the first room where it finds him.
import { INK, WHITE, YELLOW } from '../scene/kit.js'
import { figure } from '../scene/cat.js'
import { THINGS } from '../scene/things.js'

const SANS = "'Geist Variable', sans-serif"
const ROOMS = [
  { id: 'ears', name: 'Ears', asks: 'Is somebody shouting?' },
  { id: 'temper', name: 'Claws', asks: 'Is somebody rude, or asking for something back?' },
  { id: 'stomach', name: 'Stomach', asks: 'Is it about the thing that he wants?' },
  { id: 'mirror', name: 'Mirror', asks: 'Is it something nice about him?' },
  { id: 'window', name: 'Window', asks: 'Does it remind him of something?' },
  { id: 'basket', name: 'Basket', asks: 'Nothing has woken him.' },
]
const ATTIC = { id: 'attic', name: 'Attic', asks: 'Something knocks at the small door under the roof.' }
const find = (id) => ROOMS.find((r) => r.id === id) ?? ATTIC
const titled = (r) => (r.id === 'temper' ? 'The claws' : `The ${r.name.toLowerCase()}`)

const label = (word) => (word in THINGS ? 'what you put in front of him' : `“${word}”`)

export function steps({ entry }) {
  if (!entry) return [{ id: 'basket', title: 'He is asleep', text: 'Nothing has run through this house yet. Say something to him first.' }]
  const { path, word } = entry.thought
  return path.map((id, i) => {
    const last = i === path.length - 1
    const { asks } = find(id)
    if (!last) return { id, title: titled(find(id)), text: id === 'attic' ? `${asks} It stays shut.` : `${asks} No. The mouse runs on.` }
    if (id === 'basket') return { id, title: 'The basket', text: `${asks} He turns over, and says whatever is in his head.`, said: entry.text }
    return { id, title: titled(find(id)), text: word ? `${asks} Yes: ${label(word)}. He is awake.` : `${asks} No, not this.`, said: entry.text }
  })
}

// What has happened in a room during this conversation
function story(id, entries) {
  const words = [...new Set(entries.filter((e) => e.thought.path.at(-1) === id && e.thought.word).map((e) => label(e.thought.word)))]
  const name = titled(find(id))
  if (words.length) return `${name}. Here he was woken by ${words.join(', ')}.`
  if (id === 'basket') return `${name}. This is where he sleeps, as long as you are not talking about him.`
  return id === 'attic' ? 'There is a small door under the roof. It is shut, and there is something behind it.' : `${name}. Nothing has woken him here yet.`
}

// ---- Drawing ----

const fishPath = (k, size, fill, line) => k.at(0, 0, () => {
  k.path('M-9 0C-5 -5 3 -5 7 0L11 -3.5V3.5L7 0C3 5 -5 5 -9 0Z', fill, line)
  k.circle(-5, -0.8, 0.9, INK, 0)
}, 0, size)

function paw(k, x, y, size, angle = 0) {
  k.at(x, y, () => {
    k.ellipse(0, 1.5, 3, 2.2, INK, 0)
    for (const d of [-3, -1, 1, 3]) k.circle(d, -2.2 - (Math.abs(d) < 2 ? 0.8 : 0), 0.95, INK, 0)
  }, angle, size)
}

// The things in each room. 0, 0 is the middle of the floor; a room is `w` wide and `h` high.
const ART = {
  ears(k, t, w, h, { lit }) {
    const r = h * 0.3
    for (const d of [-1, 1]) {
      const twitch = lit ? Math.sin(t * 16 + d) * 0.06 : Math.max(0, Math.sin(t * 0.7 + d) - 0.95) * 3
      k.at(w * 0.26 + d * r * 0.62, 0, () => {
        k.path(`M${-r * 0.6} 0C${-r * 0.6} ${-r} ${-r * 0.1} ${-r * 1.8} ${d * r * 0.3} ${-r * 2}C${r * 0.6} ${-r * 1.4} ${r * 0.7} ${-r * 0.6} ${r * 0.6} 0Z`, WHITE, 1.3)
        k.line([[-r * 0.2, 0], [d * r * 0.2, -r * 1.4], [r * 0.25, 0]], 0.8)
      }, twitch)
    }
    for (let i = 0; i < 3; i++) {
      const p = lit ? (t * 1.4 + i / 3) % 1 : i / 3
      k.ctx.beginPath()
      k.ctx.arc(-w * 0.34, -h * 0.4, 4 + p * 14, -0.7, 0.7)
      k.paint(null, 1)
    }
  },
  temper(k, t, w, h, { cross }) {
    // A dial for how angry he is, and what the wallpaper looks like afterwards
    k.circle(w * 0.26, -h * 0.4, h * 0.22, WHITE, 1.3)
    const a = -2.3 + (cross / 3) * 2.8 + Math.sin(t * 8) * 0.04 * cross
    k.line([[w * 0.26, -h * 0.4], [w * 0.26 + Math.cos(a) * h * 0.16, -h * 0.4 + Math.sin(a) * h * 0.16]], 1.4)
    for (let i = 0; i < 5; i++) { const b = -2.3 + i * 0.7; k.line([[w * 0.26 + Math.cos(b) * h * 0.18, -h * 0.4 + Math.sin(b) * h * 0.18], [w * 0.26 + Math.cos(b) * h * 0.22, -h * 0.4 + Math.sin(b) * h * 0.22]], 0.8) }
    for (let i = 0; i < 4; i++) k.path(`M${-w * 0.4 + i * 5} ${-h * 0.78}C${-w * 0.4 + i * 5 + 3} ${-h * 0.6} ${-w * 0.4 + i * 5 - 1} ${-h * 0.5} ${-w * 0.4 + i * 5 + 4} ${-h * 0.34}`, null, 1.5)
  },
  stomach(k, t, w, h, { word }) {
    k.box(w * 0.06, -h * 0.3, w * 0.4, 2.6, WHITE, 1)
    for (const x of [w * 0.1, w * 0.42]) k.line([[x, -h * 0.3 + 2.6], [x, 0]], 1.4)
    k.ellipse(w * 0.26, -h * 0.32, 11, 2.4, WHITE)
    if (word in THINGS) return k.at(w * 0.26, -h * 0.32 - 8 + Math.sin(t * 3) * 0.5, () => THINGS[word](k), 0, 0.8)
    // Yesterday's fish
    k.line([[w * 0.26 - 8, -h * 0.36], [w * 0.26 + 8, -h * 0.36]], 0.9)
    for (let i = -2; i < 3; i++) k.line([[w * 0.26 + i * 2.6, -h * 0.36 - 2.4], [w * 0.26 + i * 2.6, -h * 0.36 + 2]], 0.8)
    k.circle(w * 0.26 - 9, -h * 0.36, 2.2, WHITE, 0.9)
  },
  mirror(k, t, w, h, { trust }) {
    k.line([[w * 0.28 - 8, 0], [w * 0.28, -8], [w * 0.28 + 8, 0]], 1.4)
    k.ellipse(w * 0.28, -h * 0.45, h * 0.2, h * 0.34, WHITE, 2)
    k.line([[w * 0.28 - 5, -h * 0.5], [w * 0.28 + 2, -h * 0.65]], 0.8)
    k.line([[w * 0.28 - 4, -h * 0.38], [w * 0.28 + 5, -h * 0.58]], 0.8)
    for (let i = 0; i < trust; i++) paw(k, w * 0.02 + i * 9, -4 - (i % 2) * 5, 0.95, 0.35)
  },
  window(k, t, w, h) {
    const [x, y, a, b] = [w * 0.06, -h * 0.82, w * 0.36, h * 0.6]
    k.box(x, y, a, b, WHITE, 0, 1.4)
    k.save(() => {
      k.ctx.beginPath()
      k.ctx.rect(x, y, a, b)
      k.ctx.clip()
      // Someone with a hat, in the rain. He does not turn around.
      const man = x + a * 0.62
      k.path(`M${man - 7} ${y + b}C${man - 7} ${y + b * 0.45} ${man + 7} ${y + b * 0.45} ${man + 7} ${y + b}Z`, INK, 0)
      k.circle(man, y + b * 0.42, 3.6, INK, 0)
      k.box(man - 6, y + b * 0.33, 12, 1.6, INK, 0.8, 0)
      k.box(man - 3.6, y + b * 0.18, 7.2, 5, INK, 1, 0)
      for (let i = 0; i < 9; i++) { const p = (t * 1.2 + i * 0.37) % 1; k.line([[x + ((i * 17) % a), y + p * b], [x + ((i * 17) % a) - 1, y + p * b + 4]], 0.7) }
    })
    k.line([[x + a * 0.3, y], [x + a * 0.3, y + b]], 1)
    k.box(x - 2, y + b, a + 4, 2.4, WHITE, 0)
  },
  basket(k, t, w, h, { asleep }) {
    const x = w * 0.12
    if (asleep) {
      k.at(x, -6, () => figure(k, t, { pose: 'sleep' }), 0, 0.95)
      for (let i = 0; i < 3; i++) { const p = (t * 0.25 + i / 3) % 1; k.text('z', x + 16 + p * 10, -12 - p * h * 0.5, 4 + p * 3, { font: SANS }) }
    }
    k.path(`M${x - 20} -8H${x + 20}L${x + 15} 0H${x - 15}Z`, WHITE, 1.3)
    for (let i = -2; i < 3; i++) k.line([[x + i * 7, -8], [x + i * 6, 0]], 0.7)
  },
}

function wallpaper(k, w, h) {
  k.save(() => {
    k.ctx.globalAlpha = 0.5
    for (let r = 0; r * 10 < h - 6; r++) for (let c = 0; c * 15 < w - 8; c++) {
      k.at(-w / 2 + 8 + c * 15 + (r % 2) * 6, -h + 7 + r * 10, () => fishPath(k, 0.42, null, 1.3), 0, r % 2 ? -1 : 1, 1)
    }
  })
}

const SWIMMERS = Array.from({ length: 13 }, (_, i) => ({ y: 0.1 + ((i * 0.37) % 0.8), size: 0.7 + ((i * 7) % 5) * 0.28, speed: 7 + ((i * 11) % 9), from: i * 61, way: i % 2 ? 1 : -1 }))
function swimmer(k, w, h, t, f) {
  const span = w + 60
  const x = ((f.from + t * f.speed) % span) - 30
  k.at(f.way > 0 ? w - x : x, f.y * h + Math.sin(t * 1.2 + f.from) * 4, () => fishPath(k, 1, WHITE, 1.1), Math.sin(t * 1.5 + f.from) * 0.07, -f.size * f.way * -1, f.size)
}

export function draw(k, w, h, t, { entry, entries, steps: list, pos }) {
  const { ctx } = k
  const path = entry?.thought.path ?? []
  const at = Math.round(pos)
  const here = path[at]
  const arrived = entry && at === path.length - 1 && Math.abs(pos - at) < 0.2
  const lit = arrived && (entry.thought.word || here === 'basket') ? here : null
  const mood = entry?.thought ?? { trust: 0, cross: 0 }

  // The house stands on the bottom of the sea.
  const ground = h - 11
  const wide = Math.min(w - 14, 216)
  const roof = 46
  const rh = (ground - roof - 8) / 3
  const rw = wide / 2
  const left = (w - wide) / 2
  const rooms = ROOMS.map((r, i) => ({ ...r, x: left + (i % 2 + 0.5) * rw, y: ground - rh * (2 - Math.floor(i / 2)) }))
  const top = ground - rh * 3
  const attic = { ...ATTIC, x: w / 2, y: top }
  const placeOf = (id) => (id === 'attic' ? attic : rooms.find((r) => r.id === id))
  const art = (r, on) => ART[r.id](k, t, rw, rh, { lit: on, cross: mood.cross, trust: mood.trust, word: on ? entry.thought.word : null, asleep: !lit && r.id === 'basket' })
  const write = (r) => k.text(r.name, r.x - rw / 2 + 5, r.y - rh + 9, 7, { font: SANS, weight: 650 })

  // Drawn in black on white first, and then turned around: the cat sees in the dark.
  k.box(0, 0, w, h, WHITE, 0, 0)
  for (let i = 0; i < 9; i++) {
    const x = ((i * 53) % w)
    k.line(Array.from({ length: 12 }, (_, j) => [x + Math.sin(t * 1.1 + j * 0.6 + i) * j * 0.5, ground - j * (3 + (i % 3) * 1.6)]), 1.6)
  }
  for (let i = 0; i < 16; i++) { const p = (t * (0.05 + (i % 4) * 0.015) + i * 0.137) % 1; k.circle(((i * 71) % w) + Math.sin(t + i) * 3, h - p * h, 1 + (i % 3), WHITE, 0.8) }
  for (const f of SWIMMERS) swimmer(k, w, h, t, f)
  k.line([[0, ground], [w, ground]], 1.4)

  k.box(left + wide * 0.72, top - roof * 0.92, 13, roof * 0.7, WHITE)
  k.poly([[left - 7, top], [w / 2, top - roof], [left + wide + 7, top]], WHITE, 1.8)
  for (const r of rooms) {
    k.box(r.x - rw / 2, r.y - rh, rw, rh, WHITE, 0, 1.6)
    k.at(r.x, r.y, () => { wallpaper(k, rw, rh); art(r, false) })
    const name = r.name.length * 4.3
    k.box(r.x - rw / 2 + 2.5, r.y - rh + 2.5, name + 5, 9.5, WHITE, 2, 0)
    write(r)
  }
  // The attic
  const open = entry && lit === 'attic'
  k.box(w / 2 - 9, top - 21, 18, 21, WHITE, [9, 9, 0, 0], 1.3)
  if (!open) k.text('?', w / 2, top - 6, 13, { align: 'center', font: SANS, weight: 700 })
  for (const i of [1, 2]) if (at > 0 || pos > 0) swimmer(k, w, h, t * 0.8 + 9, { ...SWIMMERS[i + 4], size: 0.6, y: 0.06 + i * 0.07 })

  ctx.save()
  ctx.globalCompositeOperation = 'difference'
  ctx.fillStyle = WHITE
  ctx.fillRect(0, 0, w, h)
  ctx.restore()

  // The room in which he is awake has the light on.
  if (open) {
    k.box(w / 2 - 9, top - 21, 18, 21, YELLOW, [9, 9, 0, 0], 1.3)
    k.at(w / 2 - 1, top, () => figure(k, t, { pose: 'sit', calm: true }), 0, 0.7)
  } else if (lit) {
    const r = placeOf(lit)
    k.box(r.x - rw / 2 + 1, r.y - rh + 1, rw - 2, rh - 2, YELLOW, 0, 0)
    k.at(r.x, r.y - 1, () => {
      wallpaper(k, rw, rh)
      art(r, true)
      if (lit === 'basket') return k.at(rw * 0.12, -5, () => { figure(k, t, { pose: 'sleep' }); k.box(-21, -3, 42, 8, YELLOW, 0, 0); k.path('M-20 -3H20L15 5H-15Z', WHITE, 1.3) }, 0, 0.95)
      k.at(-rw * 0.2, 0, () => figure(k, t, { pose: 'sit', flat: ['ears', 'temper'].includes(lit), calm: lit === 'mirror', turned: mood.cross === 1 && entry.text.startsWith('Mrrrrrr.') }), 0, Math.min(1.25, rh / 36))
    })
    k.box(r.x - rw / 2 + 2.5, r.y - rh + 2.5, r.name.length * 4.3 + 5, 9.5, YELLOW, 2, 0)
    write(r)
  }

  // The mouse is your message.
  if (entry && !arrived) {
    const a = placeOf(path[Math.floor(pos)])
    const b = placeOf(path[Math.min(path.length - 1, Math.floor(pos) + 1)])
    const p = pos % 1
    const [mx, my] = [a.x + (b.x - a.x) * p - 8, a.y + (b.y - a.y) * p - 4]
    // It carries what you wrote.
    if (entry.input) {
      const text = entry.input.length > 26 ? `${entry.input.slice(0, 25).trimEnd()}…` : entry.input
      const long = text.length * 3.5 + 8
      const tx = Math.min(w - long / 2 - 3, Math.max(long / 2 + 3, mx))
      k.line([[mx, my - 4], [tx, my - 14]], 2.6, WHITE)
      k.box(tx - long / 2, my - 24, long, 12, WHITE, 3, 1)
      k.text(text, tx, my - 15.6, 6.4, { align: 'center', font: SANS })
    }
    k.at(mx, my + Math.abs(Math.sin(p * 22)) * -2, () => {
      k.path('M-8 0C-14 2 -15 -5 -20 -2', null, 3.4)
      k.ctx.strokeStyle = WHITE
      k.ctx.lineWidth = 1.4
      k.ctx.stroke(new Path2D('M-8 0C-14 2 -15 -5 -20 -2'))
      k.path('M-9 3C-9 -6 4 -7 11 1C11 3 10 3 9 3Z', WHITE, 1.2)
      k.circle(0, -5, 3, WHITE, 1)
      k.circle(6, -1.4, 0.9, INK, 0)
    }, 0, b.x < a.x ? -1 : 1, 1)
  }
  const note = (id) => story(id, entries)
  return [
    { x: w / 2 - 14, y: top - 26, w: 28, h: 26, note: note('attic') },
    ...rooms.map((r) => ({ x: r.x - rw / 2, y: r.y - rh, w: rw, h: rh, note: note(r.id) })),
  ]
}
