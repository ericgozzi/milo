// The picture's thinking system: a sheet of paper. The letters of what you saw fall on one half as drops of ink,
// the sheet is folded, and opened again. There is nothing else in it. Older sheets hang on the line to dry.
import { INK, RED, WHITE } from '../scene/kit.js'
import { drawInk, dropsOf } from '../scene/blot.js'

const SANS = "'Geist Variable', sans-serif"

export function steps({ entry }) {
  if (!entry) return [{ id: 'dry', title: 'An empty sheet', text: 'There is no ink yet. Tell the picture what you see in it.' }]
  const { seen } = entry.thought
  if (!seen) return [{ id: 'dry', title: 'An empty sheet', text: 'You did not say what you see, so there was no ink, and the picture stayed as it was.', said: entry.text }]
  const { length } = dropsOf(seen)
  return [
    { id: 'ink', title: 'Your words are the ink', text: `“${seen}”. Every letter falls on the right half of the sheet as one drop. Here that makes ${length}.` },
    { id: 'fold', title: 'The sheet is folded', text: 'This is the whole method. Whatever is on the right is now on the left as well.' },
    { id: 'open', title: 'And opened again', text: 'Two halves look as if somebody had meant it. The picture has no opinion about what it is. That was you.', said: entry.text },
  ]
}

export function draw(k, w, h, t, { entry, entries, pos }) {
  const { ctx } = k
  const seen = entry?.thought.seen
  k.box(0, 0, w, h, WHITE, 0, 0)

  // The line, with everything that you have seen so far
  const line = (x) => 22 + 10 * Math.sin((x / w) * Math.PI)
  k.line(Array.from({ length: 30 }, (_, i) => [(i / 29) * w, line((i / 29) * w)]), 1)
  const old = entries.filter((e) => e.thought.seen)
  const room = Math.max(1, Math.floor((w - 60) / 34))
  old.slice(-room).forEach((e, i, all) => {
    const x = w / 2 + (i - (all.length - 1) / 2) * 34
    k.at(x, line(x), () => {
      k.box(-13, 2, 26, 32, WHITE, 0, e.id === entry.id ? 2 : 0.9)
      k.at(0, 18, () => drawInk(k, dropsOf(e.thought.seen), 0), 0, 0.33)
      k.box(-1.6, -3, 3.2, 8, e.id === entry.id ? RED : WHITE, 1, 0.9)
    }, Math.sin(t * 1.1 + i) * 0.05)
  })

  // The table and the sheet
  const size = Math.min(1.45, (h - 92) / 92, (w - 12) / 112)
  const y = 72 + ((h - 72) * 0.5 - 6)
  k.at(w / 2, y, () => {
    const half = (draw) => { k.box(0, -46, 52, 92, WHITE, 0, 1.4); draw?.() }
    if (!seen) {
      for (const s of [-1, 1]) k.at(0, 0, () => half(), 0, s, 1)
      k.line([[0, -46], [0, 46]], 0.6)
      return
    }
    const drops = dropsOf(seen)
    // Between the first two steps the left half folds over the right one, and then goes back.
    const fold = pos <= 1 ? k.clamp(pos) : 1 - k.clamp(pos - 1)
    const printed = pos > 1
    half(() => {
      ctx.save()
      ctx.beginPath()
      ctx.rect(0.7, -45.3, 50.6, 90.6)
      ctx.clip()
      drops.forEach((d, i) => {
        // Over and over, the letters fall again while you look at the first step.
        const p = pos > 0.05 ? 1 : k.clamp(((t * 0.8) % (drops.length * 0.22 + 3)) - i * 0.22)
        if (p < 1) k.text(d.letter, d.x * 1.25 + 2, d.y - (1 - p * p) * 70, 11, { align: 'center', font: SANS, weight: 700 })
        else if (pos <= 0.05) k.circle(d.x * 1.25 + 2, d.y, d.r, INK, 0)
      })
      if (pos > 0.05) k.at(0, 0, () => drawInk(k, drops, t, { sides: [1], grow: 0.8 + 0.2 * k.clamp(pos * 4) }), 0, 1.25, 1)
      ctx.restore()
    })
    const turn = Math.cos(fold * Math.PI)
    k.save(() => {
      ctx.transform(-turn, Math.sin(fold * Math.PI) * -0.16, 0, 1, 0, 0)
      half(() => { if (printed && turn > 0) k.at(0, 0, () => drawInk(k, drops, t, { sides: [1] }), 0, 1.25, 1) })
    })
    // The ink shines through the folded sheet.
    if (fold > 0.97) k.at(0, 0, () => drawInk(k, drops, t, { sides: [1], fill: '#d8d8d8' }), 0, 1.25, 1)
  }, 0, size)
  return []
}
