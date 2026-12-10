// Your thinking system, as far as this room knows it: a corridor with a door for everything that you have said.
// Nothing is interpreted here. It is only counted, turned around, and given back.
import { BLUE, GREEN, INK, RED, WHITE, wrap, YELLOW } from '../scene/kit.js'
import { drawInk, dropsOf } from '../scene/blot.js'
import { figure } from '../scene/cat.js'

const SANS = "'Geist Variable', sans-serif"
const SERIF = "'EB Garamond Variable', serif"
const some = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)

export function steps({ portrait: p }) {
  const { counts } = p
  const talks = [counts.milo && `${counts.milo} to a machine`, counts.cat && `${counts.cat} to a cat`, counts.clock && `${counts.clock} to a clock`, counts.book && `${counts.book} to ${some(p.books.length, 'book')}`, counts.blot && `${counts.blot} to a picture`].filter(Boolean)
  return [
    p.messages && { id: 'talks', title: 'To whom you spoke', text: `You said ${some(p.messages, 'thing')} in this room: ${list(talks)}. Nobody asked you to answer. You did.` },
    p.people.length && { id: 'people', title: 'Who came with you', text: p.people.length === 1 ? `You came alone, but you spoke about ${p.people[0][0]}.` : `You came alone, but you spoke about ${list(p.people.map(([name]) => name))}. The larger the frame, the more often.` },
    p.words.length && { id: 'words', title: 'The words you brought', text: p.words[0][1] > 1 ? `These were not in the room before you came. The largest is “${p.words[0][0]}”, because you said it ${p.words[0][1] === 2 ? 'twice' : `${p.words[0][1]} times`}.` : 'These were not in the room before you came. You did not say any of them twice.' },
    p.about.length && { id: 'about', title: 'What you said about yourself', text: 'In your own words. Only the pronouns have been turned around, so that you can hear them from the other side.' },
    (p.taste || p.name || p.praise.length) && {
      id: 'gifts', title: 'What you gave away',
      text: [p.praise.length && `You told a cat that he is ${list(p.praise)}.`, p.name && `You gave somebody the name ${p.name}. He had never had one.`, p.taste && `And you gave a taste to a book: “${p.taste}”.`].filter(Boolean).join(' '),
    },
    p.sights.length && { id: 'sights', title: 'What you saw', text: `There was one picture on the wall. You saw ${list(p.sights.slice(-6).map((s) => s[0].toLowerCase() + s.slice(1)))}.` },
    { id: 'rest', title: 'The last door', text: 'This one does not open. Behind it is everything that you did not type. Mi-Lo has no rule for it, and that is probably good news.' },
  ].filter(Boolean)
}

const WALLS = { talks: YELLOW, people: '#ffc2b5', words: '#8fd8ff', about: '#b9c6ff', gifts: '#9fe6bd', sights: '#ffc1dc', rest: INK }
const [W, H] = [112, 128]
const fit = (text, width, max, ratio = 0.52) => Math.min(max, width / (text.length * ratio))

function silhouette(k, kind) {
  k.path('M-9 12C-9 1 9 1 9 12Z', INK, 0)
  k.circle(0, -4, 5.4, INK, 0)
  if (/mother|mom|mum|sister|wife|daughter|grandmother|girl|aunt/.test(kind)) k.path('M-6.4 2C-8 -12 8 -12 6.4 2Z', INK, 0)
}

// What is behind each door, between -W/2 and W/2, and -H and 0.
const BEHIND = {
  talks(k, t, p) {
    const rows = [['milo', RED], ['cat', INK], ['clock', WHITE], ['book', GREEN], ['blot', BLUE]].filter(([who]) => p.counts[who])
    const names = { milo: 'Mi-Lo', cat: 'cat', clock: 'clock', book: 'books', blot: 'picture' }
    const most = Math.max(...rows.map(([who]) => p.counts[who]))
    const gap = Math.min(22, (H - 16) / rows.length)
    rows.forEach(([who, fill], i) => {
      const y = -H + 14 + i * gap
      const wide = Math.max(8, (p.counts[who] / most) * 50)
      k.text(names[who], -W / 2 + 6, y + 8, 7.5, { font: SANS })
      k.box(-12, y, wide, 11, fill, [0, 6, 6, 0])
      k.text(String(p.counts[who]), -12 + wide + 3, y + 8, 7, { font: SANS })
    })
  },
  people(k, t, p) {
    const spots = [[-22, -78, 1.25], [27, -92, 0.9], [26, -44, 0.85], [-30, -27, 0.7], [0, -24, 0.6]]
    p.people.forEach(([name], i) => {
      const [x, y, size] = p.people.length === 1 ? [0, -70, 1.7] : spots[i]
      k.at(x, y, () => {
        k.box(-16, -19, 32, 34, WHITE, 1, 1.6)
        k.box(-13, -16, 26, 28, '#fff4d6', 0, 0.8)
        k.save(() => { k.ctx.beginPath(); k.ctx.rect(-12.5, -15.5, 25, 27); k.ctx.clip(); silhouette(k, name) })
        k.text(name, 0, 23, fit(name, 46, 6.6), { align: 'center', font: SANS })
      }, Math.sin(t + i) * 0.02, size)
    })
  },
  words(k, t, p) {
    const most = p.words[0][1]
    let y = -H + 10
    p.words.forEach(([word, n], i) => {
      const size = fit(word, W - 14, 8 + (n / most) * 8, 0.58)
      if (y + size > -4) return
      y += size
      k.text(word, (i % 2 ? 1 : -1) * Math.max(0, (W - 14 - word.length * size * 0.56) / 2) * 0.9 + Math.sin(t * 0.7 + i) * 1.2, y, size, { align: 'center', font: SANS, weight: 750 })
      y += 3
    })
  },
  about(k, t, p) {
    const texts = p.about.map((a) => wrap(`${a[0].toUpperCase()}${a.slice(1)}.`, 24).slice(0, 3))
    let y = -H + 10
    for (const [i, lines] of texts.entries()) {
      const tall = lines.length * 8.6 + 7
      if (y + tall > -2) break
      k.box(-W / 2 + 5 + (i % 2) * 5, y, W - 15, tall, WHITE, i % 2 ? [6, 6, 0, 6] : [6, 6, 6, 0], 1)
      lines.forEach((line, j) => k.text(line, -W / 2 + 10 + (i % 2) * 5, y + 9.4 + j * 8.6, 7, { font: SANS, weight: 550 }))
      y += tall + 4
    }
  },
  gifts(k, t, p) {
    k.line([[-W / 2, -62], [W / 2, -62]], 1.6)
    k.line([[-W / 2, -16], [W / 2, -16]], 1.6)
    if (p.praise.length) {
      k.at(-24, -62, () => figure(k, t, { pose: 'sit', calm: true }), 0, 1.3)
      p.praise.slice(0, 4).forEach((word, i) => k.text(word, 24, -H + 22 + i * 11, fit(word, 50, 8.5), { align: 'center', font: SANS }))
    }
    if (p.taste) {
      k.path('M-46 -34H-14C-14 -20 -22 -17 -30 -17C-38 -17 -46 -20 -46 -34Z', WHITE, 1.3)
      for (let i = 0; i < 3; i++) k.line(Array.from({ length: 7 }, (_, j) => [-38 + i * 8 + Math.sin(t * 2 + j + i) * 1.6, -37 - j * 2.6]), 0.9)
    }
    if (p.name) {
      k.box(-2, -46, 52, 22, WHITE, 2, 1.3)
      k.text(p.name, 24, -31, fit(p.name, 46, 11, 0.45), { align: 'center', font: SERIF })
    }
  },
  sights(k, t, p) {
    const all = p.sights.slice(-6)
    const columns = all.length > 2 ? 3 : all.length
    const size = columns === 3 ? 0.42 : columns === 2 ? 0.62 : 1.05
    const rows = Math.ceil(all.length / columns)
    all.forEach((seen, i) => {
      k.at(((i % columns) - (columns - 1) / 2) * (W / columns - 1), -H / 2 + (Math.floor(i / columns) - (rows - 1) / 2) * 56, () => {
        k.box(-39, -48, 78, 96, WHITE, 1, 1.6)
        drawInk(k, dropsOf(seen), t)
      }, 0, size)
    })
  },
}

export function draw(k, w, h, t, { portrait: p, steps: doors, pos }) {
  const { ctx } = k
  const pitch = Math.max(170, w * 0.5)
  const floor = h - 26
  const size = Math.min(1.12, (floor - 34) / H)
  const left = pos * pitch - w / 2
  k.box(0, 0, w, h, WHITE, 0, 0)
  const spots = []
  k.at(-left, 0, () => {
    k.line([[left, 12], [left + w, 12]], 1)
    k.line([[left, floor - 9], [left + w, floor - 9]], 1)
    k.line([[left, floor], [left + w, floor]], 1.6)
    for (let x = Math.floor(left / 30) * 30; x < left + w + 60; x += 30) k.line([[x, floor], [x - 22 + (x - left - w / 2) * 0.12, h]], 0.6)
    doors.forEach((door, i) => {
      const x = i * pitch
      if (Math.abs(x - left - w / 2) > w / 2 + pitch / 2) return
      const on = k.clamp(1.25 - Math.abs(pos - i) * 1.5)
      const locked = door.id === 'rest'
      k.at(x, floor, () => {
        k.box(-W / 2 - 7, -H - 7, W + 14, H + 7, WHITE, 1, 1.5)
        k.box(-W / 2, -H, W, H, WALLS[door.id], 0, 1.4)
        if (!locked) {
          k.save(() => {
            ctx.beginPath()
            ctx.rect(-W / 2, -H, W, H)
            ctx.clip()
            BEHIND[door.id](k, t + i, p)
          })
          k.box(-W / 2, -H, W, H, null, 0, 1.4)
        }
        // The door, hinged on the left
        const swing = locked ? 0 : on * on * (3 - 2 * on)
        if (swing < 0.995) k.save(() => {
          ctx.translate(-W / 2, 0)
          ctx.transform(Math.cos(swing * Math.PI / 2), -swing * 0.12, 0, 1, 0, 0)
          k.box(0, -H, W, H, WHITE, 0, 1.5)
          k.box(10, -H + 10, W - 20, 46, WHITE, 1, 0.9)
          k.box(10, -60, W - 20, 50, WHITE, 1, 0.9)
          k.circle(W - 8, -62, 3, locked ? RED : WHITE, 1.1)
          if (locked) {
            // Light under the door, and somebody behind it
            k.text('?', W / 2, -H + 43, 30, { align: 'center', font: SANS, weight: 700 })
            const walk = W / 2 + Math.sin(t * 0.5) * 30
            k.box(3, -3, W - 6, 3, YELLOW, 0, 0.6)
            for (const d of [-5, 5]) k.box(walk + d - 3, -3, 6, 3, INK, 0, 0)
          }
        })
      }, 0, size)
      // Somebody has been here as well.
      for (let j = 0; j < 3; j++) k.at(x + pitch / 2 - 18 + j * 15, floor + 8 + (j % 2) * 6, () => {
        k.ellipse(0, 1, 2.6, 1.8, INK, 0)
        for (const d of [-2.4, -0.8, 0.8, 2.4]) k.circle(d, -1.9 - (Math.abs(d) < 2 ? 0.7 : 0), 0.75, INK, 0)
      }, 1.4)
      spots.push({ x: x - pitch / 2 - left, y: 0, w: pitch, h, step: i })
    })
  })
  return spots
}
