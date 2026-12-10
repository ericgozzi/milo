// Mi-Lo's thinking system: a factory in full colour. Your message rides through it on a wagon, and every machine on the way
// is a step that this answer really went through. `t` is always an engine trace.
import { BLUE, GREEN, INK, mix, RED, WHITE, YELLOW } from '../scene/kit.js'

const PIXEL = "'Jersey 15', sans-serif"
const SANS = "'Geist Variable', sans-serif"
const ORANGE = '#ff8a1f'
const PINK = '#ff7eb6'
const CREAM = '#fff4d6'
const ROOMS = {
  input: { wall: '#8fd8ff', low: '#3fb4f2', name: 'The cutter' },
  rank: { wall: '#ffc2b5', low: '#ff8f7d', name: 'The scales' },
  sieve: { wall: '#ffb45e', low: ORANGE, name: 'The sieve' },
  mirror: { wall: '#b9c6ff', low: '#7f95f7', name: 'The mirror' },
  memory: { wall: '#ffe98a', low: YELLOW, name: 'The drawers' },
  outside: { wall: '#9fe6bd', low: '#4cc486', name: 'The outside line' },
  press: { wall: '#ffc1dc', low: PINK, name: 'The press' },
}
export const colourOf = (id) => ROOMS[id]?.low ?? WHITE

// ---- What happened, in words ----

const wordsOf = (t) => t.clauses.flat()
const usedParts = (t) => t.rule?.parts.filter((p) => p.used && p.words.length) ?? []

function because(t) {
  const { source, outside, misses } = t
  const chosen = wordsOf(t).find((w) => w.chosen)
  if (source === 'crisis') return 'A safety phrase was found, so every other rule was skipped. A person can help you better than a machine: findahelpline.com.'
  if (source === 'rule') return `“${chosen.text}” was the heaviest word with a pattern that fits.`
  if (source === 'notice') return 'This is not an answer. Mi-Lo is reporting on its own condition.'
  if (source === 'clue') return 'This is not an answer from the rules. Mi-Lo is telling you what it knows about the missing things.'
  if (source === 'static') return 'The antenna is missing, so Mi-Lo receives a world that does not exist.'
  if (source === 'amnesia') return 'The tape reel is missing, so Mi-Lo has forgotten you, and everything that you said.'
  if (source === 'broken') return `The red lamp is missing, so Mi-Lo cannot weigh the words. It guessed “${chosen.text}”.`
  if (source === 'repeat') return 'You sent the same message before, so Mi-Lo points that out instead of starting over.'
  if (outside?.cause === 'lookup') return `${outside.asked ? 'You asked about' : 'Mi-Lo has no rule for'} “${outside.term}”, so that one term was looked up on Wikipedia.`
  if (outside?.cause === 'silence') return 'Nobody said anything for a while, so the outside line opened by itself.'
  if (outside?.cause === 'keyword') return `“${chosen.text}” opens the outside line whenever there is something to report.`
  const none = 'No pattern fits this sentence.'
  if (outside) return `${none} It is miss ${misses.count} of ${misses.every}, so the outside line opens.`
  if (source === 'memory') return `${none} The oldest phrase in the drawers is used instead.`
  return `${none} The drawers are empty too, so a stock phrase is used.`
}

export function steps({ trace: t, missing }) {
  if (t.source === 'crisis') return [{ id: 'off', title: 'Everything is switched off', text: because(t) }]
  const words = wordsOf(t)
  const out = []
  const add = (id, text) => out.push({ id, title: ROOMS[id].name, text })
  if (t.input !== null) {
    add('input', `Your message is cut into ${words.length === 1 ? 'one word' : `${words.length} words`}. Red words are keywords that Mi-Lo knows. Blue words are pronouns that it can turn around.`)
    const heavy = words.reduce((a, b) => ((b.rank ?? -1) > (a?.rank ?? -1) ? b : a), null)
    const weighed = heavy?.rank > 0 ? `Every keyword has a weight. “${heavy.text}” is the heaviest, with ${heavy.rank}.` : 'None of these words weighs anything.'
    add('rank', t.attempts.length ? weighed : `${t.source === 'broken' ? '' : `${weighed} `}${because(t)}`)
  }
  if (t.attempts.length) add('sieve', `The sentence falls until it lands on a pattern that fits. ${because(t)}`)
  if (usedParts(t).length) {
    const turned = usedParts(t).some((p) => p.words.some((w) => w.changed))
    add('mirror', missing === 'tube' ? 'The blue tube is missing, so your words come back exactly as you said them.' : turned ? 'Mi-Lo uses your own words in the answer, but “I” and “you” have to change places first.' : 'Mi-Lo uses your own words in the answer. There was nothing to turn around in them.')
  }
  if (t.memory.stored || t.memory.recalled) {
    add('memory', [t.memory.recalled && `Mi-Lo opens the oldest drawer: “your ${t.memory.recalled}”.`, t.memory.stored && `You said “my”, so “your ${t.memory.stored}” goes into a drawer, for when nothing else fits.`].filter(Boolean).join(' '))
  }
  if (t.outside) add('outside', `${t.attempts.length || t.input === null ? `${because(t)} ` : ''}Condition: ${t.outside.when}.`)
  const fromRule = piecesOf(t).length > 1 || t.source === 'stock'
  add('press', [
    t.input === null && !t.outside && because(t),
    fromRule && `Answer ${t.rule.index + 1} of ${t.rule.total} for this pattern.${t.rule.total > 1 ? ' Next time, it will be the next one.' : ''}${t.rule.pieces.some((p) => p.n) ? ' The black pieces are yours.' : ''}`,
    !fromRule && (t.outside || t.input !== null) && 'The sentence is printed as it is.',
    t.stalled && 'A wheel is missing, so the press stops before the end.',
  ].filter(Boolean).join(' '))
  return out
}

const piecesOf = (t) => (t.rule && !t.stalled && ['rule', 'memory', 'stock', 'broken', 'repeat'].includes(t.source) ? t.rule.pieces : [{ text: t.reply }])

// ---- The factory ----

const CHAR = 0.6 // width of a letter in Geist Mono
const room = (text, size) => text.length * CHAR * size + size
const fit = (text, width, max, min = 3.4) => Math.max(min, Math.min(max, width / (text.length * CHAR + 1)))
const cut = (text, width, size) => {
  const n = Math.floor(width / (CHAR * size) - 1)
  return text.length > n ? `${text.slice(0, Math.max(1, n - 1))}…` : text
}
const colour = (w) => (w.key ? RED : w.pronoun ? BLUE : WHITE)

// A label with text in it, centred on x, y.
function tag(k, x, y, text, size, fill = WHITE) {
  const wide = room(text, size)
  k.box(x - wide / 2, y - size * 0.8, wide, size * 1.6, fill, size * 0.35, 1)
  k.text(text, x, y + size * 0.35, size, { align: 'center', fill: fill === RED || fill === BLUE || fill === INK ? WHITE : INK })
}

// Sets items in centred rows, as large as possible. Returns [{ item, x, y, size }], around 0, 0.
function flow(items, textOf, width, height, max, lead = 2, gap = 1.4) {
  for (let size = max; ; size -= 0.5) {
    const rows = [[]]
    let used = 0
    for (const item of items) {
      const wide = textOf(item).length * CHAR * size + size * gap
      if (used + wide > width && rows.at(-1).length) { rows.push([]); used = 0 }
      rows.at(-1).push({ item, wide })
      used += wide
    }
    if (rows.length * size * lead > height && size > 3) continue
    return rows.flatMap((row, r) => {
      let x = -row.reduce((sum, i) => sum + i.wide, 0) / 2
      return row.map(({ item, wide }) => {
        x += wide
        return { item, x: x - wide / 2, y: (r - (rows.length - 1) / 2) * size * lead, size }
      })
    })
  }
}

const pipe = (k, points, fill, width = 7) => {
  k.line(points, width + 2.4)
  k.line(points, width, fill)
}
// Something that flows through a pipe
function pulse(k, points, t, width = 2.6) {
  const { ctx } = k
  ctx.save()
  ctx.setLineDash([5, 13])
  ctx.lineDashOffset = -t * 26
  ctx.lineCap = 'round'
  k.line(points, width, WHITE)
  ctx.restore()
}
const lamp = (k, x, y, r, fill, on = true) => {
  if (on) for (let i = 0; i < 8; i++) k.at(x, y, () => k.line([[r + 1.6, 0], [r + 3.6, 0]], 0.9), (i / 8) * k.TAU)
  k.circle(x, y, r, on ? fill : WHITE, 1)
  if (on) k.circle(x - r * 0.3, y - r * 0.35, r * 0.25, WHITE, 0)
}

// Each station is drawn around x = 0, between y = `top` and the floor at y = 0, and `s` wide.
// `on` goes from 0 to 1 as the wagon arrives.
const STATIONS = {
  input(k, { t, s, top, time, on }) {
    k.gear(-s / 2 + 12, top + 24, 18, 9, time * 0.9, YELLOW)
    k.gear(s / 2 - 12, top + 20, 13, 8, -time * 1.3, PINK)
    // The blade
    const chop = Math.max(0, Math.sin(time * 4)) ** 4 * 9
    k.box(-44, top + 2, 88, 16, RED, 3)
    for (const x of [-33, 33]) { k.box(x - 3, top + 18, 6, 20, CREAM, 0, 1); k.circle(x, top + 10, 3.4, YELLOW, 1) }
    k.poly([[-38, top + 22 + chop], [38, top + 22 + chop], [38, top + 29 + chop], [-38, top + 35 + chop]], WHITE)
    k.line([[-34, top + 25 + chop], [30, top + 25 + chop]], 0.6)
    const space = -top - 58
    for (const [i, { item, x, y, size }] of flow(wordsOf(t), (w) => w.text, s - 6, space, 8).entries()) {
      const fall = (1 - on) * (30 + (i % 4) * 12)
      k.at(x, -space / 2 - 8 + y - fall + Math.sin(time * 2 + i) * 0.5, () => tag(k, 0, 0, item.text, size, colour(item)), (1 - on) * (i % 2 ? 0.5 : -0.5))
    }
  },

  // Words stand on pistons. The heavier the word, the higher it goes.
  rank(k, { t, s, top, time, on, missing }) {
    const all = wordsOf(t).map((w, i) => ({ ...w, i }))
    const size = s < 150 ? 5 : 6
    const wide = (w) => Math.max(13, room(w.text, size) + 2)
    let left = s - 4
    const kept = [...all].sort((a, b) => b.chosen - a.chosen || (b.rank ?? -1) - (a.rank ?? -1) || b.pronoun - a.pronoun).filter((w) => (left -= wide(w)) >= 0).sort((a, b) => a.i - b.i)
    const tall = -top - 30
    const most = Math.max(10, ...all.map((w) => w.rank ?? 0))
    let x = -kept.reduce((sum, w) => sum + wide(w), 0) / 2
    for (const w of kept) {
      const c = x + wide(w) / 2
      const up = (w.key ? 10 : 7) + Math.sqrt((missing === 'lamp' ? 0 : w.rank ?? 0) / most) * (tall - 22) * on + Math.sin(time * 2.4 + w.i) * 0.8
      k.box(c - 5.5, -up, 11, up, w.key ? RED : w.pronoun ? BLUE : WHITE, 0)
      for (let y = 5; y < up - 10; y += 6) k.line([[c - 5.5, -y], [c + 5.5, -y]], 0.6)
      if (w.key && missing !== 'lamp') k.text(String(w.rank), c, -up + 7, 5, { align: 'center', fill: WHITE })
      tag(k, c, -up - size, w.text, size, w.chosen ? INK : WHITE)
      if (w.chosen && on > 0.6) lamp(k, c, -up - size * 2 - 7, 4.2, RED)
      x += wide(w)
    }
    if (kept.length < all.length) k.text(`and ${all.length - kept.length} more`, s / 2 - 2, top + 8, 5, { align: 'right', font: SANS })
    if (!all.length) k.text('Nothing to weigh', 0, -30, 8, { align: 'center', font: SANS })
  },

  // The sentence falls past the patterns until one holds it.
  sieve(k, { t, s, top, time, on }) {
    const tried = t.attempts.slice(-4)
    const hit = tried.at(-1).matched ? tried.length - 1 : -1
    const parts = hit < 0 ? [] : t.rule.parts
    const foot = parts.length && t.rule.pattern ? 38 : 8
    const gap = Math.min(24, (-top - foot - 20) / tried.length)
    const well = s / 2 - 17
    const [a, b] = [top + 14, -foot - 6]
    k.poly([[well - 18, top - 2], [well + 18, top - 2], [well + 11, a], [well - 11, a]], RED)
    k.box(well - 11, a, 22, b - a + 6, CREAM, 0)
    const yOf = (i) => a + 14 + i * gap
    tried.forEach((r, i) => {
      const y = yOf(i)
      const text = cut(r.pattern, s - 52, 5.4)
      k.box(-s / 2, y - 7, s - 30, 13, r.matched ? WHITE : '#ffd9a6', 3, r.matched ? 1.8 : 0.9)
      k.text(text, -s / 2 + 5, y + 1.6, 5.4)
      k.text(r.matched ? 'fits' : 'no', s / 2 - 34, y + 1.6, 5, { align: 'right', font: SANS, weight: r.matched ? 750 : 500 })
      // The trapdoor
      if (r.matched) k.box(well - 11, y + 2, 22, 4, GREEN, 0)
      else for (const d of [-1, 1]) k.at(well + d * 11, y + 2, () => k.box(0, -1.2, 10, 2.4, ORANGE, 0, 0.9), d < 0 ? 1.25 : Math.PI - 1.25)
    })
    const end = hit < 0 ? b + 4 : yOf(hit) + 2
    const fall = on < 0.6 ? 0 : Math.min(1, ((time * 0.45) % 1.8))
    k.circle(well, a - 2 + (end - a - 3) * fall * fall, 5, YELLOW)
    if (foot < 20) return
    // What each piece of the pattern has caught
    const names = t.rule.pattern.split(' ')
    const texts = parts.map((p) => p.words.map((w) => w.from).join(' ') || '–')
    const long = texts.map((text) => Math.min(24, Math.max(7, text.length)))
    let x = -s / 2
    parts.forEach((p, i) => {
      const text = texts[i]
      const wide = (s * long[i]) / long.reduce((a, b) => a + b)
      const size = fit(text, wide - 3, 7, 4)
      k.box(x, -31, wide, 25, p.used ? INK : WHITE, 0)
      k.line([[x, -21], [x + wide, -21]], 0.8, p.used ? WHITE : INK)
      k.text(cut({ '*': 'anything', '+': 'something' }[names[i]] ?? names[i] ?? '', wide - 2, 4.4), x + 3, -24, 4.4, { fill: p.used ? WHITE : INK, weight: 500 })
      k.text(cut(text, wide - 1, size), x + 3, -11, size, { fill: p.used ? WHITE : INK })
      x += wide
    })
  },

  // Above the water are your words, below it are Mi-Lo's.
  mirror(k, { t, s, top, time, on }) {
    const words = usedParts(t).flatMap((p) => p.words)
    const middle = top / 2
    k.ellipse(0, middle, s / 2 - 2, -top / 2 - 4, WHITE, 3.4)
    k.save(() => {
      const { ctx } = k
      ctx.beginPath()
      ctx.ellipse(0, middle, s / 2 - 4, -top / 2 - 6, 0, 0, k.TAU)
      ctx.clip()
      k.box(-s / 2, middle, s, -middle, BLUE, 0, 0)
      for (let i = 0; i < 4; i++) k.line(Array.from({ length: 24 }, (_, j) => [-s / 2 + (j * s) / 23, middle + i * 5 + Math.sin(time * 2 + j * 0.7 + i) * 1.3]), 0.9, i ? mix(BLUE, WHITE, 0.45) : INK)
      const across = (time * 40) % (s * 2)
      k.poly([[across - s, top], [across - s + 12, top], [across - s - 28, middle], [across - s - 40, middle]], '#dcebff', 0)
    })
    const set = flow(words, (w) => (w.to.length > w.from.length ? w.to : w.from), s * 0.82, -top * 0.28, 9, 2)
    for (const { item: w, x, y, size } of set) {
      tag(k, x, middle + top * 0.2 + y, w.from, size, w.changed ? YELLOW : WHITE)
      const down = middle - top * 0.23 + y
      k.save(() => { k.ctx.globalAlpha = on; tag(k, x, down, w.to, size, w.changed ? YELLOW : WHITE) })
    }
    k.text('you', 0, top + 12, 6, { align: 'center', font: SANS })
    k.text('Mi-Lo', 0, -8, 6, { align: 'center', font: SANS, fill: WHITE })
  },

  memory(k, { t, s, top, time, on }) {
    const { stack, stored, recalled } = t.memory
    const rows = [...(recalled && recalled !== stack[0] ? [{ text: recalled, open: true, out: true }] : []), ...stack.map((m) => ({ text: m, open: m === stored }))].slice(-4)
    while (rows.length < 4) rows.push(null)
    const wide = Math.min(s - 24, 150)
    const tall = (-top - 10) / 4
    k.box(-wide / 2 - 5, top + 2, wide + 10, -top - 2, ORANGE, 4)
    rows.forEach((row, i) => {
      const y = top + 6 + i * tall
      const pull = row?.open ? on * 5 + Math.sin(time * 2) * 0.5 : 0
      if (pull) k.box(-wide / 2, y, wide, tall - 4, INK, 1)
      k.box(-wide / 2 - pull * 0.5, y + pull, wide + pull, tall - 4, row ? (row.open ? WHITE : YELLOW) : CREAM, 2)
      k.box(-9, y + pull + tall - 9, 18, 2.6, INK, 1.3, 0)
      if (!row) return
      const text = `your ${row.text}`
      const size = fit(text, wide - 8, 7, 4.4)
      k.text(cut(text, wide - 2, size), 0, y + pull + tall / 2 - 2, size, { align: 'center' })
      if (row.open) tag(k, wide / 2 - 8, y + pull, row.out ? 'out' : 'new', 5, RED)
    })
  },

  outside(k, { t, s, top, time }) {
    const r = Math.min(34, -top * 0.27)
    const y = top + r + 4
    pipe(k, [[-s / 2 - 4, y], [-r, y]], GREEN, 11)
    pulse(k, [[-s / 2 - 4, y], [-r, y]], time, 4)
    pipe(k, [[0, y + r], [0, -42]], GREEN, 11)
    pulse(k, [[0, y + r], [0, -42]], time, 4)
    k.circle(0, y, r + 5, YELLOW, 1.4)
    for (let i = 0; i < 12; i++) k.circle(Math.cos((i / 12) * k.TAU) * (r + 2.5), y + Math.sin((i / 12) * k.TAU) * (r + 2.5), 1, INK, 0)
    // The world turns behind the glass.
    k.circle(0, y, r, '#0b2a6f')
    k.save(() => {
      k.ctx.beginPath()
      k.ctx.arc(0, y, r, 0, k.TAU)
      k.ctx.clip()
      for (let i = 0; i < 14; i++) k.circle(((i * 37) % (r * 2)) - r, y - r + ((i * 23) % (r * 2)), 0.6, WHITE, 0)
      k.circle(0, y + 3, r * 0.68, '#4db5ff')
      k.ctx.beginPath()
      k.ctx.arc(0, y + 3, r * 0.68 - 0.6, 0, k.TAU)
      k.ctx.clip()
      for (let i = 0; i < 4; i++) {
        const x = ((time * 6 + i * 21) % 84) - 42
        k.ellipse(x, y - 6 + (i % 3) * 10, 10, 6 + (i % 2) * 3, GREEN, 0.9)
      }
    })
    for (let i = 0; i < t.misses.every; i++) lamp(k, s / 2 - 12, top + 10 + i * 14, 4, GREEN, i < t.misses.count)
    // The tape that comes out of the wall
    const text = t.outside.wire
    k.box(-34, -46, 68, 9, GREEN, 2)
    k.box(-s / 2, -36, s, 28, WHITE, 1)
    for (const { item, x, y: line, size } of flow(text.split(' '), (w) => w, s - 4, 24, 8, 1.4)) k.text(item, x, -22 + line + size * 0.35, size, { align: 'center' })
  },

  press(k, { t, s, top, time, on }) {
    k.gear(-s / 2 + 10, top + 22, 20, 10, time * 0.7, GREEN)
    k.gear(s / 2 - 10, top + 22, 20, 10, -time * 0.7, BLUE)
    const down = t.stalled ? 4 : Math.max(0, Math.sin(time * 2.2)) ** 3 * 8
    for (const x of [-26, 26]) k.box(x - 5, top - 10, 10, 28 + down, YELLOW, 0)
    k.box(-s / 2 + 12, top + 16 + down, s - 24, 17, RED, 3)
    for (let i = 0; i < 5; i++) k.circle(-s / 2 + 24 + (i * (s - 48)) / 4, top + 24.5 + down, 2.6, i % 2 ? YELLOW : WHITE, 0.9)
    const paper = -top - 48
    k.box(-s / 2 + 2, -paper - 4, s - 4, paper, WHITE, 1, 1.6)
    const words = piecesOf(t).flatMap((p) => p.text.split(' ').filter(Boolean).map((text) => ({ text, mine: Boolean(p.n) })))
    const shown = Math.ceil(words.length * k.clamp(on * 1.4 - 0.2))
    flow(words, (w) => w.text, s - 12, paper - 10, 11, 1.55, 0.7).forEach(({ item, x, y, size }, i) => {
      if (i >= shown) return
      const at = -paper / 2 - 4 + y
      const wide = room(item.text, size) - size * 0.45
      if (item.mine) k.box(x - wide / 2, at - size * 0.72, wide, size * 1.44, INK, size * 0.2, 0)
      k.text(item.text, x, at + size * 0.34, size, { align: 'center', fill: item.mine ? WHITE : INK })
    })
  },
}

const PATTERNS = {
  input: (k, x, y) => k.circle(x, y, 2, WHITE, 0),
  rank: (k, x, y) => k.line([[x - 4, y], [x + 4, y]], 1.4, WHITE),
  sieve: (k, x, y) => k.poly([[x - 3, y + 2], [x, y - 3], [x + 3, y + 2]], '#ffd19a', 0),
  mirror: (k, x, y) => k.poly([[x - 3.4, y], [x, y - 3.4], [x + 3.4, y], [x, y + 3.4]], '#d6deff', 0),
  memory: (k, x, y) => k.box(x - 2.4, y - 2.4, 4.8, 4.8, WHITE, 1, 0),
  outside: (k, x, y) => { k.line([[x - 3, y], [x + 3, y]], 1.2, '#d3f5e0'); k.line([[x, y - 3], [x, y + 3]], 1.2, '#d3f5e0') },
  press: (k, x, y) => k.circle(x, y, 2.6, '#ffe0ee', 0),
}

// After a message that matters, nothing here moves.
function drawOff(k, w, h) {
  const floor = h - 30
  k.box(0, 0, w, h, WHITE, 0, 0)
  k.line([[0, floor], [w, floor]])
  for (const [x, r] of [[w / 2 - 46, 26], [w / 2 + 46, 26]]) k.gear(x, floor - 46, r, 10, 0.2, WHITE)
  k.box(w / 2 - 14, floor - 62, 28, 44, WHITE, 3)
  k.box(w / 2 - 4, floor - 42, 8, 18, INK, 3)
  k.text('off', w / 2, floor - 49, 7, { align: 'center', font: SANS })
}

export function draw(k, w, h, time, { trace: t, missing, steps: list, pos }) {
  if (t.source === 'crisis') {
    drawOff(k, w, h)
    return []
  }
  const s = Math.min(w - 14, 210)
  const pitch = s + 34
  const floor = h - 30
  const top = 46
  const spots = []
  const left = pos * pitch - w / 2
  const range = [0, list.length - 1]
  const roomAt = (i) => ROOMS[list[k.clamp(i, ...range)].id]
  k.at(-left, 0, () => {
    for (let i = Math.floor((left + pitch / 2) / pitch); (i - 0.5) * pitch < left + w; i++) {
      const at = roomAt(i)
      const x = (i - 0.5) * pitch
      k.box(x, 0, pitch, floor, at.wall, 0, 0)
      for (let a = 0; a < pitch / 22; a++) for (let b = 0; b < floor / 18; b++) PATTERNS[list[k.clamp(i, ...range)].id](k, x + 11 + a * 22 + (b % 2) * 11, 8 + b * 18)
      k.box(x, floor - 22, pitch, 22, at.low, 0)
      k.box(x, floor, pitch, 30, i % 2 ? WHITE : CREAM, 0, 0)
    }
    // Pipes run through the whole building.
    for (const [i, fill] of [RED, BLUE, GREEN].entries()) {
      const line = [[left - 10, 7 + i * 9], [left + w + 10, 7 + i * 9]]
      pipe(k, line, fill, 5)
      pulse(k, line, time * (i % 2 ? -0.6 : 0.8) + left / 26, 2)
    }
    for (let i = 0; i <= list.length; i++) k.box((i - 0.5) * pitch - 5, 0, 10, floor, [YELLOW, RED, WHITE, GREEN, PINK][i % 5], 0)
    list.forEach((step, i) => {
      const x = i * pitch
      if (Math.abs(x - left - w / 2) > w / 2 + pitch / 2) return
      const on = k.clamp(1.3 - Math.abs(pos - i) * 1.6)
      k.at(x, floor, () => STATIONS[step.id](k, { t, s, top: top - floor, time: time + i, on, missing }))
      const name = `${i + 1}. ${ROOMS[step.id].name}`
      k.line([[x - 24, 30], [x - 24, 34]]); k.line([[x + 24, 30], [x + 24, 34]])
      k.box(x - 44, 30, 88, 13, INK, 3, 0)
      k.text(name, x, 40, 11, { align: 'center', font: PIXEL, weight: 400, fill: WHITE })
      spots.push({ x: x - pitch / 2 - left, y: 0, w: pitch, h, step: i })
    })
    // The rail, and the wagon with your words, or with the finished answer
    k.line([[left, floor], [left + w, floor]], 1.8)
    k.line([[left, h - 4], [left + w, h - 4]], 2.4)
    for (let x = Math.floor(left / 14) * 14; x < left + w; x += 14) k.line([[x, h - 4], [x, h]], 1.4)
    k.at(pos * pitch, h - 4, () => {
      const at = list[Math.round(pos)]?.id
      const load = wordsOf(t).slice(0, 10)
      if (at === 'press') k.at(0, -15 + Math.sin(time * 5) * 0.4, () => { k.box(-15, -9, 30, 12, WHITE, 1); for (const y of [-6, -3, 0]) k.line([[-11, y], [y ? 11 : 4, y]], 0.8) }, -0.05)
      else load.forEach((word, i) => k.box(-18 + i * 3.6, -20 - (i % 2) * 1.5, 4.4, 9, colour(word), 1, 0.9))
      k.poly([[-23, -13], [23, -13], [18, -3.5], [-18, -3.5]], ORANGE)
      for (const x of [-12, 12]) k.at(x, -3, () => { k.circle(0, 0, 4, WHITE); k.line([[-4, 0], [4, 0]], 0.9); k.line([[0, -4], [0, 4]], 0.9) }, (pos * pitch) / 4)
    })
  })
  return spots
}
