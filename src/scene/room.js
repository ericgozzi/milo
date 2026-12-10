// The consulting room: window, clock with pendulum, ink blot, bookcase and plant.
import { drawPicture, PICTURE } from './blot.js'
import { INK, WHITE } from './kit.js'
import { CASE_W, drawCase } from './book.js'
import { drawCat } from './cat.js'
import { drawView } from './view.js'

const FLOOR = 17
export const SIDE = 84 // wall needed on each side of the machine
export const ABOVE = 84 // or, on narrow screens, above it

// `machine` is the space the machine takes up: { x, y, w }. `loose(i)` is the angle at which
// the window, the clock, the picture and the bookcase hang. Returns where the sill, the books and the clock are.
export function drawRoom(k, w, h, t, world, machine, loose = () => 0) {
  const { ctx } = k
  // Draws something that hangs from a nail at `x`, `y`.
  const askew = (x, y, i, draw) => { let place; k.at(x, y, () => { ctx.translate(-x, -y); place = draw() }, loose(i)); return place }
  const floor = h - FLOOR
  const cx = machine.x + machine.w / 2

  ctx.fillStyle = WHITE
  ctx.fillRect(0, 0, w, h)

  // Skirting and floorboards
  k.box(-300, floor - 8, w + 600, 8, WHITE)
  for (let i = -24; i <= 24; i++) k.line([[cx + i * 32, floor], [cx + i * 44, h]], 0.5)
  k.line([[-300, floor], [w + 300, floor]])
  k.ellipse(cx, h - 4, machine.w * 0.52, 9, WHITE)
  k.ellipse(cx, h - 4, machine.w * 0.46, 6.4, WHITE, 0.8)

  const side = machine.x
  let sill
  let shelf
  let clock
  let blot
  const hang = (x, y, size) => {
    const nail = y - (PICTURE.h / 2) * size
    askew(x - 12 * size, nail, 2, () => k.at(x, y, () => drawPicture(k, t, world.blot, world.card), 0, size))
    return { x: x - (PICTURE.w / 2) * size, y: y - (PICTURE.h / 2) * size, w: PICTURE.w * size, h: PICTURE.h * size }
  }
  if (side >= SIDE - 1) {
    // Window on the left, clock on the right, and more on the walls if there is space.
    const ww = Math.min(150, side - 30)
    const wx = (side - ww) / 2
    // The window has only slipped a little, or the cat would fall off.
    sill = drawWindow(k, wx, 15, ww, Math.min(112, floor - 42), t, world, loose(0))
    const mid = machine.x + machine.w + side / 2
    if (side >= 190) {
      clock = askew(mid - side * 0.2, 7, 1, () => drawClock(k, mid - side * 0.2, 36, 29, t, world, true))
      blot = hang(mid + side * 0.23, 52, 1.3)
    } else {
      clock = askew(mid, 7, 1, () => drawClock(k, mid, 36, 29, t, world, true))
      blot = hang(24, floor - 14, 0.5)
    }
    const size = Math.min(0.8, (side - 14) / CASE_W)
    shelf = askew(mid + (CASE_W * size) / 2, h - 5, 3, () => drawCase(k, mid - (CASE_W * size) / 2 + 2, h - 5, size, world))
    if (side >= 200) drawPlant(k, wx + ww + 28, h - 5, t, world)
  } else {
    // Narrow screens: hang both above the machine.
    const wh = machine.y - 32
    const ww = Math.min(wh * 1.8, w * 0.5)
    const r = Math.min(32, machine.y / 2 - 9)
    const gap = (w - ww - 26 - r * 2) / 3
    sill = drawWindow(k, gap + 13, 14, ww, wh, t, world, loose(0))
    clock = askew(w - gap - r, 8, 1, () => drawClock(k, w - gap - r, 8 + r, r, t, world, false))
    shelf = drawCase(k, w - CASE_W * 0.34 - 3, h - 4, 0.34, world)
    blot = hang(16, floor - 12, 0.5) // leaning against the wall
  }
  return { sill, shelf, clock, blot }
}

function drawWindow(k, x, y, w, h, t, world, tilt) {
  const { ctx } = k
  k.box(x - 4, y - 4, w + 8, h + 8, WHITE, 3, 1.4)
  k.save(() => {
    ctx.beginPath()
    ctx.rect(x, y, w, h)
    ctx.clip()
    ctx.translate(x, y)
    const zoom = k.clamp(h / 62, 0.6)
    ctx.scale(zoom, zoom)
    drawView(k, w / zoom, h / zoom, t, world)
  })
  k.box(x, y, w, h, null)
  k.box(x + w / 2 - 1.8, y, 3.6, h, WHITE)
  if (h > 45) {
    k.box(x, y + h * 0.36, w, 3.6, WHITE)
    ctx.fillStyle = WHITE
    ctx.fillRect(x + w / 2 - 1.2, y + h * 0.36 + 0.6, 2.4, 2.4)
  }

  // Curtains breathe, more so in the wind.
  const cw = Math.min(17, w * 0.14)
  for (const side of [-1, 1]) {
    const ex = side < 0 ? x - 7 : x + w + 7
    const sway = Math.sin(t * 0.9 + side) * (1 + Math.min(3, world.wind / 14))
    const inner = ex - side * cw
    ctx.beginPath()
    ctx.moveTo(ex, y - 8)
    ctx.lineTo(inner, y - 8)
    ctx.bezierCurveTo(inner - side * 2, y + h * 0.4, ex - side * (cw * 0.3), y + h * 0.6, ex - side * (cw * 0.7) + sway, y + h + 6)
    ctx.lineTo(ex, y + h + 6)
    ctx.closePath()
    k.paint(WHITE)
    k.line([[ex - side * cw * 0.5, y - 6], [ex - side * cw * 0.3, y + h * 0.5], [ex - side * cw * 0.35 + sway * 0.6, y + h + 4]], 0.8)
  }
  // The rail, with one screw missing
  k.at(x - 9, y - 9, () => k.box(-4, -2, w + 26, 4, WHITE, 2), tilt * 0.6)
  k.box(x - 10, y + h + 4, w + 20, 5, WHITE, 1)
  if (world.sighting?.id === 'cat') drawCat(k, x - 4, y + h + 4, w + 8, t, world.sighting)
  return { x: x - 4, y: y + h + 4, w: w + 8 }
}

function drawClock(k, cx, cy, r, t, { now, hands }, pendulum) {
  const d = new Date(now)
  // `hands` is set while somebody is turning them: minutes after twelve.
  const [h, m, s] = hands === null ? [d.getHours() % 12, d.getMinutes(), d.getSeconds()] : [Math.floor(hands / 60), hands % 60, 0]
  if (pendulum) {
    // Pendulum case
    k.box(cx - 12, cy + r - 6, 24, 48, WHITE, 3)
    k.box(cx - 8, cy + r, 16, 37, WHITE, 2, 0.9)
    k.at(cx, cy + r - 4, () => {
      k.line([[0, 0], [0, 28]], 1.2)
      k.circle(0, 31, 4.6, WHITE, 1.1)
    }, Math.sin(t * Math.PI) * 0.1)
  }
  k.circle(cx, cy, r, WHITE, 1.4)
  k.circle(cx, cy, r * 0.82, WHITE)
  for (let i = 0; i < 12; i++) k.at(cx, cy, () => k.line([[0, -r * 0.74], [0, -r * (i % 3 ? 0.67 : 0.58)]], i % 3 ? 0.9 : 1.8), (i * Math.PI) / 6)
  k.save(() => {
    k.ctx.lineCap = 'round'
    k.at(cx, cy, () => k.line([[0, 2], [0, -r * 0.4]], 2.4), ((h + m / 60) / 12) * k.TAU)
    k.at(cx, cy, () => k.line([[0, 3], [0, -r * 0.6]], 1.7), ((m + s / 60) / 60) * k.TAU)
    k.at(cx, cy, () => k.line([[0, 5], [0, -r * 0.62]], 0.8), (s / 60) * k.TAU)
  })
  k.circle(cx, cy, 1.6, INK, 0)
  return { x: cx, y: cy, r }
}

function drawPlant(k, x, y, t, { wind }) {
  const { ctx } = k
  const leaves = [[-1.15, 30], [-0.72, 40], [-0.28, 47], [0.16, 46], [0.6, 41], [1.08, 31]]
  leaves.forEach(([a, length], i) => {
    const sway = Math.sin(t * 1.1 + i * 1.3) * (0.03 + wind / 900)
    k.at(x, y - 16, () => {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(-6, -length * 0.4, -5, -length * 0.8, 0, -length)
      ctx.bezierCurveTo(5, -length * 0.8, 6, -length * 0.4, 0, 0)
      k.paint(WHITE)
      k.line([[0, -3], [0, -length * 0.82]], 0.7)
    }, a + sway)
  })
  k.poly([[x - 11, y - 17], [x + 11, y - 17], [x + 8, y], [x - 8, y]], WHITE)
  k.box(x - 12.5, y - 20, 25, 5, WHITE, 1)
}
