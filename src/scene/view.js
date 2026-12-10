// The view from the window: sky, weather, town, and whatever is passing by.
import { INK, WHITE } from './kit.js'

/* world: { now, light (0 night - 1 day), dusk (0-1), day (0-1 from sunrise to sunset), night (0-1),
            moon (0-1), code, wind, kp, sighting } */
export function drawView(k, w, h, t, world) {
  const { ctx, TAU } = k
  const { light, code } = world
  const cover = code >= 3 ? 1 : code === 2 ? 0.35 : 0
  const ground = h * 0.8

  ctx.fillStyle = WHITE
  ctx.fillRect(0, 0, w, h)

  // Stars, and northern lights when the sun is active
  const clear = (1 - light) * (1 - cover)
  if (clear > 0.05) {
    for (let i = 0; i < w / 5; i++) {
      const [x, y] = [(i * 31.7) % w, (i * 17.3) % (h * 0.6)]
      const r = clear * (i % 4 ? 0.55 : 2.2 * (0.6 + 0.4 * Math.sin(t * 1.5 + i * 2.4)))
      if (i % 4) k.circle(x, y, r, INK, 0)
      else { k.line([[x - r, y], [x + r, y]], 0.7); k.line([[x, y - r], [x, y + r]], 0.7) }
    }
    if (world.kp >= 5) {
      for (let x = 0; x < w; x += 4) {
        const y = h * 0.2 + Math.sin(x / 11 + t * 0.6) * 6 + Math.sin(x / 5 - t) * 2
        k.line([[x, y], [x, y + h * 0.2 + Math.sin(x / 7 + t) * 5]], 0.5)
      }
    }
  }

  // Sun and moon travel from left to right.
  const arc = (p) => [w * (0.08 + p * 0.84), h * (0.62 - Math.sin(p * Math.PI) * 0.44)]
  const r = Math.min(10, h * 0.11)
  if (light > 0.02 && cover < 1) {
    const [x, y] = arc(world.day)
    k.at(x, y, () => { for (let i = 0; i < 12; i++) { k.line([[0, -r - 2.5], [0, -r - 5 - (i % 2) * 2]], 1); ctx.rotate(TAU / 12) } }, t * 0.15)
    k.circle(x, y, r, WHITE)
  } else if (light <= 0.02 && cover < 1) {
    const [x, y] = arc(world.night)
    drawMoon(k, x, y, r, world.moon)
  }

  if (world.sighting && !['cat', 'train'].includes(world.sighting.id)) drawFlyer(k, w, h, t, world.sighting)

  // Clouds drift with the wind.
  const clouds = code >= 2 ? Math.ceil(w / (code >= 3 ? 34 : 60)) + 1 : code === 1 ? 1 : 0
  const drift = t * (1.2 + world.wind / 10)
  for (let i = 0; i < clouds; i++) {
    const span = w + 60
    const x = ((i * (code >= 3 ? 37 : 63) + drift * (1 + (i % 3) * 0.3)) % span) - 30
    drawCloud(k, x, h * (0.12 + 0.13 * (i % 3)), 0.8 + (i % 2) * 0.35)
  }
  if (code >= 95 && (t % 7 < 0.12 || (t % 7 > 0.22 && t % 7 < 0.3))) {
    k.poly([[w * 0.6, h * 0.2], [w * 0.52, h * 0.5], [w * 0.6, h * 0.48], [w * 0.54, h * 0.8], [w * 0.72, h * 0.4], [w * 0.62, h * 0.42], [w * 0.69, h * 0.2]], WHITE)
  }

  drawTown(k, w, h, ground, t, world)
  if (world.sighting?.id === 'train') drawTrain(k, w, h, t, world.sighting)

  const snow = (code >= 71 && code <= 77) || code === 85 || code === 86
  if (snow) {
    for (let i = 0; i < w / 2; i++) k.circle((i * 29 + Math.sin(t + i) * 4 + t * world.wind * 0.3) % w, (i * 53 + t * (9 + (i % 4) * 2)) % h, 1.1 + (i % 3) * 0.3, WHITE, 0.6)
  } else if (code >= 51) {
    const heavy = code >= 63 && code !== 80 ? 1 : 0.55
    const slant = Math.min(5, world.wind / 8)
    for (let i = 0; i < (w / 1.8) * heavy; i++) {
      const y = (i * 53.3 + t * (95 + (i % 5) * 9)) % (h + 10) - 8
      const x = (i * 29.7 + (y / h) * slant * 8) % w
      k.line([[x, y], [x + slant * 0.8, y + 6]], 0.6)
    }
  }
  if (code >= 45 && code <= 48) {
    for (let i = 0; i < 9; i++) {
      const x = ((i * 41 + t * 3) % (w + 80)) - 60
      k.line([[x, h * (0.42 + i * 0.055)], [x + 34 + (i % 3) * 14, h * (0.42 + i * 0.055)]], 1.6)
    }
  }
}

function drawMoon(k, x, y, r, phase) {
  const { ctx } = k
  k.circle(x, y, r, INK)
  // The lit half, plus or minus an ellipse for the edge of the shadow
  const waxing = phase < 0.5
  const bulge = Math.cos(phase * k.TAU) * r
  ctx.beginPath()
  ctx.arc(x, y, r - 0.5, -Math.PI / 2, Math.PI / 2, !waxing)
  ctx.ellipse(x, y, Math.abs(bulge), r - 0.5, 0, Math.PI / 2, -Math.PI / 2, waxing === (bulge > 0))
  ctx.fillStyle = WHITE
  ctx.fill()
}

function drawCloud(k, x, y, size) {
  k.at(x, y, () => {
    k.path('M-15 6C-22 6 -21 -3 -14 -3C-13 -11 -2 -13 2 -6C7 -11 16 -7 14 0C21 0 20 6 15 6Z', WHITE, 1.1)
  }, 0, size)
}

function drawTown(k, w, h, ground, t, { light, wind }) {
  const { ctx } = k
  const night = 1 - light
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w; x += 4) ctx.lineTo(x, ground - 6 - Math.sin(x / 21 + 1) * 5 - Math.sin(x / 9) * 1.5)
  ctx.lineTo(w, h)
  k.paint(WHITE)

  for (let i = 0, x = 3; x < w - 6; i++) {
    const bw = 13 + ((i * 7) % 8)
    if (i % 4 === 2) {
      // Trees bend with the wind.
      const sway = Math.sin(t * (1 + wind / 18) + i) * (0.03 + Math.min(0.25, wind / 160))
      k.at(x + 6, h, () => {
        k.box(-1, -9, 2, 9, WHITE, 0, 0.8)
        k.ellipse(0, -14, 5, 7.5, WHITE)
      }, sway)
      x += 13
      continue
    }
    const bh = 12 + ((i * 5) % 9)
    const y = h - bh
    if (i % 3 === 0) {
      for (let s = 0; s < 3; s++) {
        const p = (t * 0.28 + s / 3) % 1
        ctx.globalAlpha = 0.6 * (1 - p)
        k.circle(x + bw * 0.75 + p * (3 + wind * 0.4), y - 8 - p * 12, 1.2 + p * 2.6, WHITE, 0.7)
      }
      ctx.globalAlpha = 1
      k.box(x + bw * 0.68, y - 7, 2.6, 7, WHITE, 0, 0.9)
    }
    k.box(x, y, bw, bh + 4, WHITE, 0, 1)
    k.poly([[x - 1.5, y], [x + bw / 2, y - 7], [x + bw + 1.5, y]], WHITE, 1)
    for (let j = 0; j < 2; j++) {
      const lit = night > 0.4 && Math.sin(i * 12.9 + j * 4 + Math.floor(t / 9 + i * 0.37)) > -0.4
      k.box(x + 3 + j * (bw - 9), y + 4, 3, 4, night > 0.4 && !lit ? INK : WHITE, 0, 0.7)
    }
    x += bw + 1
  }
}

function drawTrain(k, w, h, t, { progress, flip }) {
  const length = 92
  const x = -length + progress * (w + length)
  k.box(-2, h - 5, w + 4, 8, WHITE, 0, 1)
  k.at(flip ? w - x : x, h - 5, () => {
    for (let i = 0; i < 4; i++) {
      const cx = i * 23
      k.box(cx, -12, 21.5, 11, WHITE, i === 3 ? [1, 6, 1, 1] : 1, 1)
      for (let j = 0; j < 3; j++) k.box(cx + 3 + j * 6, -9.5, 4, 4, WHITE, 0.5, 0.7)
      for (const wx of [5, 16]) k.circle(cx + wx, -0.5, 2, INK, 0)
    }
  }, 0, flip ? -1 : 1, 1 + Math.sin(t * 18) * 0.012)
}

// Everything that crosses the sky
function drawFlyer(k, w, h, t, { id, progress, flip }) {
  const { ctx } = k
  const along = -26 + progress * (w + 52)
  const x = flip ? w - along : along
  const y = h * 0.3 + Math.sin(progress * 7) * 4
  const side = flip ? -1 : 1
  const flap = Math.sin(t * 9)

  if (id === 'birds') {
    for (const [dx, dy] of [[0, 0], [-7, -4], [-7, 5], [-14, -8], [-14, 9]]) {
      const f = Math.sin(t * 9 + dx) * 2.4
      k.line([[x + dx * side - 4, y + dy - f], [x + dx * side, y + dy + 0.8], [x + dx * side + 4, y + dy - f]], 1.3)
    }
  } else if (id === 'plane') {
    for (const dy of [-1, 1]) k.line([[x - 14 * side, y + dy], [x - 60 * side, y + dy]], 0.5)
    k.at(x, y, () => {
      k.path('M-11 0L-14 -6H-11L-6 -1.5H8C13 -1.5 13 3 8 3H-8Z', WHITE, 1)
      k.path('M1 1L-5 8H-2L6 1Z', WHITE, 1)
      for (let i = 0; i < 3; i++) k.circle(-2 + i * 4, 0.2, 0.7, INK, 0)
    }, 0, side, 1)
  } else if (id === 'balloon') {
    k.at(x, h * 0.34 + Math.sin(t * 0.8) * 3, () => {
      k.line([[-4, 9], [-2, 15]], 0.8)
      k.line([[4, 9], [2, 15]], 0.8)
      k.path('M0 -15C13 -15 13 1 4 10H-4C-13 1 -13 -15 0 -15Z', WHITE, 0)
      k.path('M0 -15C6 -13 6 2 2 10H-2C-6 2 -6 -13 0 -15Z', WHITE, 0.8)
      k.path('M0 -15C13 -15 13 1 4 10H-4C-13 1 -13 -15 0 -15Z', null, 1.2)
      k.box(-3, 15, 6, 4.5, WHITE, 1, 1)
    }, Math.sin(t * 0.7) * 0.05)
  } else if (id === 'kite') {
    k.at(x, y + Math.sin(t * 2) * 5, () => {
      k.poly([[0, -8], [6, 0], [0, 9], [-6, 0]], WHITE)
      k.line([[0, -8], [0, 9]], 0.8)
      ctx.beginPath()
      for (let i = 0; i < 18; i++) ctx.lineTo(Math.sin(t * 4 + i / 2) * 2.5, 9 + i * 1.2)
      ctx.lineWidth = 1
      ctx.strokeStyle = INK
      ctx.stroke()
    }, 0.4 + Math.sin(t * 2.4) * 0.3)
  } else if (id === 'satellite') {
    k.at(x, h * 0.18 + progress * 6, () => {
      for (const dx of [-9, 4]) k.box(dx, -2.5, 5, 5, WHITE, 0, 0.8)
      k.box(-3.5, -1.3, 7, 2.6, WHITE, 1, 0.8)
    }, 0.2)
  } else if (id === 'bat') {
    k.at(x, y + Math.sin(t * 3) * 6, () => {
      k.path(`M0 2C-3 ${-2 + flap * 3} -7 ${-5 - flap * 4} -12 ${-3 - flap * 5}C-9 0 -9 2 -7 3C-4 2 -2 4 0 6C2 4 4 2 7 3C9 2 9 0 12 ${-3 - flap * 5}C7 ${-5 - flap * 4} 3 ${-2 + flap * 3} 0 2Z`, INK, 1)
    })
  } else if (id === 'saucer') {
    k.at(x, h * 0.28 + Math.sin(t * 2.2) * 4, () => {
      if (Math.sin(t * 7) > -0.6) for (const a of [-1, 0, 1]) k.line([[a * 5, 6], [a * 13, 36]], 0.6)
      k.path('M-6 -1C-6 -10 6 -10 6 -1Z', WHITE, 1)
      k.ellipse(0, 1, 13, 4.2, WHITE)
      for (let i = 0; i < 4; i++) k.circle(-7.5 + i * 5, 1.6, 1.1, Math.floor(t * 5 + i) % 4 ? WHITE : INK, 0.6)
    }, Math.sin(t * 1.7) * 0.12)
  } else if (id === 'umbrella') {
    k.at(x, y + Math.sin(t * 2) * 5, () => {
      k.line([[0, -7], [0, 8], [2, 10], [4, 8]], 1.2)
      k.path('M-11 0C-10 -13 10 -13 11 0C8 -2 6 -2 3.7 0C2 -2 -2 -2 -3.7 0C-6 -2 -8 -2 -11 0Z', WHITE)
    }, t * 1.1)
  }
}
