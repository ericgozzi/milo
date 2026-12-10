// The clock's thinking system: a movement with one wheel for every question that he asks himself, in order.
// A wheel only turns if its answer is yes. If the last answer is no, the movement jams there.
import { INK, RED, WHITE, wrap, YELLOW } from '../scene/kit.js'

const MONO = "'Geist Mono Variable', monospace"
const LOCKS = [['why', 'a reason'], ['how', 'a way'], ['set', 'an hour'], ['done']]

export function steps({ entry }) {
  if (!entry) return [{ id: 'idle', title: 'Nothing to decide', text: 'The movement runs, but nobody has asked him anything yet.' }]
  const { tests } = entry.thought
  return tests.map(([question, yes], i) => {
    const last = i === tests.length - 1
    return {
      id: String(i), title: `${i + 1}. ${question}`,
      text: yes ? 'Yes. This wheel turns, and he does not ask any further.' : last ? 'No. The movement stops here.' : 'No. He goes on to the next wheel.',
      ...(last && { said: entry.text }),
    }
  })
}

// Small lines at the edge of a circle, like on a dial
function ticks(k, x, y, r, count, long, angle = 0) {
  for (let i = 0; i < count; i++) {
    const a = angle + (i / count) * k.TAU
    const d = i % 5 ? long * 0.5 : long
    k.line([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * (r - d), y + Math.sin(a) * (r - d)]], i % 5 ? 0.5 : 1.1)
  }
}

function wheel(k, x, y, r, angle, fill, ghost) {
  const { ctx } = k
  k.at(x, y, () => {
    const teeth = 24
    ctx.beginPath()
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * k.TAU
      const d = i % 4 < 2 ? r : r * 0.91
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d)
    }
    ctx.closePath()
    if (ghost) ctx.setLineDash([2, 2.4])
    k.paint(ghost ? null : fill, ghost ? 0.7 : 1.2)
    ctx.setLineDash([])
    if (ghost) return
    k.circle(0, 0, r * 0.8, WHITE, 0.9)
    // Five spokes
    for (let i = 0; i < 5; i++) k.at(0, 0, () => { k.poly([[r * 0.3, -r * 0.1], [r * 0.8, -r * 0.06], [r * 0.8, r * 0.06], [r * 0.3, r * 0.1]], fill, 0.9) }, (i / 5) * k.TAU)
  }, angle)
}

export function draw(k, w, h, t, { entry, steps: list, pos }) {
  const { ctx } = k
  const tests = entry?.thought.tests ?? []
  k.box(0, 0, w, h, WHITE, 0, 0)

  // The back of his own face, seconds and all
  const second = Math.floor(t) + k.clamp((t % 1) * 7)
  const far = Math.max(w * 0.43, h * 0.47)
  ticks(k, w / 2, h * 0.5, far, 60, 9, (second / 60) * k.TAU)
  for (const r of [far + 4, far - 14, far - 17]) { ctx.beginPath(); ctx.arc(w / 2, h * 0.5, r, 0, k.TAU); k.paint(null, 0.6) }
  // The pendulum swings behind everything.
  k.at(w / 2, -70, () => {
    k.line([[-1.5, 0], [-1.5, h + 10]], 0.8)
    k.line([[1.5, 0], [1.5, h + 10]], 0.8)
    k.circle(0, h + 18, 20, WHITE, 1.3)
    k.circle(0, h + 18, 15, WHITE, 0.7)
  }, Math.sin(t * Math.PI) * 0.24)

  const r = Math.min(46, (h - 108) / 2, w * 0.32)
  const pitch = r * 1.93
  const y = 62 + r
  const spots = []
  const at = (i) => w / 2 + (i - pos) * pitch
  const asked = (i) => pos > i - 0.4
  const name = (i, text) => {
    const lines = wrap(text, 17)
    const tall = lines.length * 7 + 5
    const x = at(i)
    k.line([[x, 56 - 4], [x, y - r * 0.9]], 0.8)
    k.box(x - pitch * 0.47, 54 - tall, pitch * 0.94, tall, WHITE, 1, 1.1)
    lines.forEach((line, j) => k.text(line, x, 54 - tall + 8.6 + j * 7, Math.min(6, (pitch * 0.9) / (line.length * 0.6)), { align: 'center', font: MONO }))
  }

  for (let i = tests.length + 2; i >= -3; i--) {
    const x = at(i)
    if (x < -r || x > w + r) continue
    const test = tests[i]
    const turn = i % 2 ? Math.PI / 24 : 0
    if (!entry) { wheel(k, x, y, r, t * 0.3 * (i % 2 ? -1 : 1) + turn, WHITE); continue }
    if (!test) { wheel(k, x, y, r, turn, WHITE, true); continue }
    const last = i === tests.length - 1
    const known = asked(i)
    const stuck = known && last && !test[1]
    const turning = known && test[1]
    wheel(k, x, y, r, turn + (turning ? t * 0.8 : stuck ? Math.max(0, Math.sin(t * 5)) ** 8 * 0.05 : 0), turning ? YELLOW : stuck ? RED : WHITE)
    k.circle(x, y, r * 0.36, WHITE, 1.3)
    if (known) k.text(test[1] ? 'yes' : 'no', x, y + 3.4, Math.min(10, r * 0.27), { align: 'center', font: MONO, weight: 700 })
    if (stuck) k.at(x + pitch / 2, y, () => k.poly([[-5, -24], [5, -24], [2, 5], [-2, 5]], INK), 0.2)
    name(i, test[0])
    spots.push({ x: x - pitch / 2, y: 20, w: pitch, h: y + r - 20, step: i })
  }

  // What he needs before he will do something for you. He does not say it in advance.
  const open = entry ? LOCKS.findIndex(([id]) => id === entry.thought.step) : 0
  const wide = Math.min(150, w - 16) / 3
  for (let i = 0; i < 3; i++) {
    const x = w / 2 + (i - 1) * wide
    const done = open > i
    k.box(x - wide / 2, h - 22, wide, 15, done ? INK : WHITE, 0, 1.2)
    k.text(done ? LOCKS[i][1] : '?', x, h - 12.2, 6, { align: 'center', font: MONO, fill: done ? WHITE : INK })
    ctx.beginPath()
    ctx.arc(x + (done ? 4 : 0), h - 22 - (done ? 2 : 0), 5, Math.PI, 0)
    k.paint(null, 1.6)
  }
  return spots.map((s) => ({ ...s, step: Math.min(s.step, list.length - 1) }))
}
