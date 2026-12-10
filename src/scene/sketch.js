// The room draws itself when the door opens. While this runs, every line of a scene is a pen that moves along it,
// with a coloured tip. The scene does not know about it: only the canvas behaves differently.
import { BLUE, GREEN, RED, YELLOW } from './kit.js'

export const SKETCH_S = 3.8 // from an empty room to a finished one
const STARTS_S = 2 // in this time, all the pens have started
const TIP = 26
const TIPS = [RED, BLUE, YELLOW, GREEN]
let total = 900 // how many strokes and fills there are; counted in every frame

// Calls `draw` as it looks `since` seconds after the first line.
export function sketch(ctx, since, draw) {
  const { stroke, fill, fillText } = Object.getPrototypeOf(ctx)
  let n = 0
  const age = () => since - (n++ / total) * STARTS_S - ((n * 37) % 11) * 0.03
  const faded = (a, paint) => {
    const { globalAlpha } = ctx
    ctx.globalAlpha = globalAlpha * Math.min(1, a * 3)
    paint()
    ctx.globalAlpha = globalAlpha
  }
  ctx.stroke = (...path) => {
    const a = age()
    if (a <= 0) return
    const dash = ctx.getLineDash()
    if (dash.length) return faded(a, () => stroke.apply(ctx, path))
    const length = 420 * a + 900 * a * a
    ctx.setLineDash([length, 1e5])
    stroke.apply(ctx, path)
    if (ctx.strokeStyle === '#000000') {
      const { strokeStyle, lineWidth, lineDashOffset } = ctx
      const tip = Math.min(TIP, length)
      ctx.setLineDash([tip, 1e5])
      Object.assign(ctx, { strokeStyle: TIPS[n % 4], lineWidth: lineWidth + 1, lineDashOffset: tip - length })
      stroke.apply(ctx, path)
      Object.assign(ctx, { strokeStyle, lineWidth, lineDashOffset })
    }
    ctx.setLineDash(dash)
  }
  ctx.fill = (...path) => {
    const a = age()
    if (a > 0) faded(a, () => fill.apply(ctx, path))
  }
  ctx.fillText = (...text) => {
    const a = age()
    if (a > 0) faded(a, () => fillText.apply(ctx, text))
  }
  try {
    draw()
  } finally {
    for (const name of ['stroke', 'fill', 'fillText']) delete ctx[name]
    total = Math.max(1, n)
  }
}
