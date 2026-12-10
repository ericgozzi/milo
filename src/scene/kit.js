// Drawing helpers for a line drawing: white shapes, one bold ink outline, and colour only where a part is switched on.
export const INK = '#000'
export const WHITE = '#fff'
// Each signal colour has one meaning; style.css has the same four.
export const RED = '#e30613' // keyword
export const BLUE = '#0047ab' // reflection
export const YELLOW = '#ffd400' // memory
export const GREEN = '#00804a' // outside world

const TAU = Math.PI * 2
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

const rgb = (hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
export const mix = (a, b, t) => {
  const [x, y] = [rgb(a), rgb(b)]
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * clamp(t)).toString(16).padStart(2, '0')).join('')}`
}

export function createKit(ctx) {
  const paint = (fill, line = 1.2) => {
    if (fill) { ctx.fillStyle = fill; ctx.fill() }
    if (line) { ctx.lineWidth = line; ctx.strokeStyle = INK; ctx.stroke() }
  }
  const k = {
    ctx, paint, clamp, TAU,
    // Runs `draw` with its own transform, clip and alpha.
    save(draw) { ctx.save(); draw(); ctx.restore() },
    at(x, y, draw, angle = 0, sx = 1, sy = sx) {
      ctx.save()
      ctx.translate(x, y)
      if (angle) ctx.rotate(angle)
      if (sx !== 1 || sy !== 1) ctx.scale(sx, sy)
      draw()
      ctx.restore()
    },
    box(x, y, w, h, fill, r = 0, line) {
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, r)
      paint(fill, line)
    },
    circle(x, y, r, fill, line) {
      ctx.beginPath()
      ctx.arc(x, y, Math.max(0, r), 0, TAU)
      paint(fill, line)
    },
    ellipse(x, y, rx, ry, fill, line) {
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
      paint(fill, line)
    },
    poly(points, fill, line, close = true) {
      ctx.beginPath()
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      if (close) ctx.closePath()
      paint(fill, line)
    },
    path(d, fill, line) {
      const p = new Path2D(d)
      if (fill) { ctx.fillStyle = fill; ctx.fill(p) }
      if (line !== 0) { ctx.lineWidth = line ?? 1.2; ctx.strokeStyle = INK; ctx.stroke(p) }
    },
    line(points, width = 1.2, colour = INK) {
      ctx.beginPath()
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.lineWidth = width
      ctx.strokeStyle = colour
      ctx.stroke()
    },
    text(string, x, y, size, { fill = INK, align = 'left', font = "'Geist Mono Variable', monospace", weight = 600 } = {}) {
      ctx.font = `${weight} ${size}px ${font}`
      ctx.textAlign = align
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = fill
      ctx.fillText(string, x, y)
    },
    gear(x, y, r, teeth, angle, fill) {
      k.at(x, y, () => {
        ctx.beginPath()
        for (let i = 0; i < teeth * 4; i++) {
          const a = (i / (teeth * 4)) * TAU
          const d = i % 4 < 2 ? r : r * 0.76
          ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d)
        }
        ctx.closePath()
        paint(fill, 1)
        k.circle(0, 0, r * 0.3, WHITE, 1)
        k.circle(r * 0.5, 0, r * 0.1, INK, 0)
      }, angle)
    },
  }
  return k
}

export function wrap(string, width) {
  const lines = ['']
  for (const word of string.split(' ')) {
    const line = lines.at(-1)
    if (line && line.length + 1 + word.length > width) lines.push(word)
    else lines[lines.length - 1] = line ? `${line} ${word}` : word
  }
  return lines
}
