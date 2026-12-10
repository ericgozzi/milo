// The cat: passing by on the sill, stealing a part, sitting in the window with it, and, in the end, asleep on the machine.
import { INK, WHITE } from './kit.js'
import { THINGS } from './things.js'

// One figure, facing right, standing at 0, 0.
// { pose: 'walk' | 'sit' | 'jump' | 'sleep', flat: ears down, calm: eyes closed, turned: shows his back, mouth: id of a thing }
export function figure(k, t, { pose, flat, calm, turned, mouth }) {
  const { ctx } = k
  ctx.lineCap = 'round'
  if (pose === 'sleep') {
    const breath = Math.sin(t * 1.3) * 0.6
    k.path(`M-14 0C-17 ${-10 - breath} 6 ${-13 - breath} 11 0Z`, INK)
    k.line([[-12, -1.5], [-16, 1], [-17, 7 + Math.sin(t * 0.8) * 1.5]], 3, INK)
  } else {
    const tail = Math.sin(t * (flat ? 9 : 2.2)) * 4
    ctx.beginPath()
    ctx.moveTo(-9, pose === 'sit' ? -3 : -8)
    ctx.quadraticCurveTo(-17, -10, -15 + tail * 0.5, -20 + tail * 0.3)
    ctx.lineWidth = 3
    ctx.strokeStyle = INK
    ctx.stroke()
  }

  if (pose === 'sit') {
    k.path('M-9 0C-11 -9 -3 -15 3 -15C7 -10 7 -4 7 0Z', INK)
  } else if (pose !== 'sleep') {
    const step = Math.sin(t * 9)
    const legs = pose === 'jump' ? [[-7, -5], [-4, -5], [4, 6], [7, 6]] : [[-7, step * 2], [-4, -step * 2], [4, -step * 2], [7, step * 2]]
    for (const [x, dx] of legs) k.line([[x, -6], [x + dx, pose === 'jump' ? -2 : 0]], 2.6, INK)
    k.box(-10, -12, 19, 8, INK, 4)
  }
  const [hx, hy] = { sit: [4, -18], sleep: [10, -3.5] }[pose] ?? [10, -14]
  k.at(hx, hy, () => {
    k.path(flat
      ? 'M-5 -2L-8.5 -5L-2 -5H2L8.5 -5L5 -2C5 5 -5 5 -5 -2Z'
      : 'M-5 -2L-4.5 -8L-1.5 -5H1.5L4.5 -8L5 -2C5 5 -5 5 -5 -2Z', INK)
    if (turned) return
    for (const x of [-2, 2]) {
      if (calm || pose === 'sleep') k.line([[x - 1.2, -1.2], [x, -0.4], [x + 1.2, -1.2]], 0.7, WHITE)
      else if (t % 4 > 0.15) k.circle(x, -1, 1.1, WHITE, 0)
    }
    // A grin goes where a grin belongs; everything else hangs from his mouth.
    if (mouth === 'grin') k.at(0, 1.6, () => THINGS.grin(k), 0, 0.44)
    else if (mouth) k.at(pose === 'sit' ? 1 : 4, 5.5, () => THINGS[mouth](k), 0, 0.78)
  }, pose === 'sit' ? Math.sin(t * 0.9) * (turned ? 0.05 : 0.15) : 0)
}

// Walks along the sill, sits down for a while, walks on. `x`, `y` is the left end of the sill.
export function drawCat(k, x, y, w, t, { progress, flip }) {
  const p = progress < 0.35 ? progress / 0.35 * 0.5 : progress < 0.7 ? 0.5 : 0.5 + (progress - 0.7) / 0.3 * 0.5
  const sitting = progress >= 0.35 && progress < 0.7
  k.at(flip ? x + w - w * p : x + w * p, y, () => {
    k.ctx.globalAlpha = k.clamp(Math.min(progress, 1 - progress) * 25)
    figure(k, t, { pose: sitting ? 'sit' : 'walk' })
  }, 0, flip ? -1 : 1, 1)
}

const SIZE = 1.35
const lerp = (a, b, p) => a + (b - a) * p
const part = (p, from, to) => Math.min(1, Math.max(0, (p - from) / (to - from)))
const arc = (a, b, p, height) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) - Math.sin(p * Math.PI) * height })

// Where each part sits in the machine, and where he stands to take it.
const LEFT = { x: 38, y: 32 }
const SPOTS = {
  lamp: { hole: { x: 88.8, y: 61.5 }, stand: LEFT },
  gear: { hole: { x: 94.5, y: 132.5 }, stand: { x: 52, y: 149 } },
  tube: { hole: { x: 30.5, y: 54 }, stand: LEFT },
  antenna: { hole: { x: 164, y: 15 }, stand: { x: 140, y: 32 } },
  reel: { hole: { x: 145, y: 85 }, stand: { x: 140, y: 32 } },
}
export const GRAB = 0.5 // the moment in the theft when the part leaves the machine

// Draws the cat during the game and returns where he sits in the window, or null.
export function drawThief(k, t, game, p, nearness, sill, machine) {
  const { scene, mood, mouth } = game
  const at = (q) => ({ x: machine.x + q.x, y: machine.y + q.y })
  const cat = (pos, options, left = false) => k.at(pos.x, pos.y, () => figure(k, t, options), 0, left ? -SIZE : SIZE, SIZE)
  const restAt = (near) => ({ x: sill.x + sill.w * (0.3 + 0.15 * near), y: sill.y })
  const start = { x: sill.x + 6, y: sill.y }
  const edge = { x: sill.x + sill.w - 8, y: sill.y }

  if (scene?.kind === 'theft') {
    const spot = SPOTS[scene.part]
    const stand = at(spot.stand)
    const rest = restAt(0)
    const carried = p > GRAB + 0.06 ? scene.part : null
    if (p < 0.22) cat({ x: lerp(start.x, edge.x, p / 0.22), y: sill.y }, { pose: 'walk' })
    else if (p < 0.36) cat(arc(edge, stand, part(p, 0.22, 0.36), 16), { pose: 'jump' })
    else if (p < 0.64) cat(stand, { pose: p < 0.42 ? 'walk' : 'sit', mouth: carried })
    else if (p < 0.78) cat(arc(stand, edge, part(p, 0.64, 0.78), 16), { pose: 'jump', mouth: carried }, true)
    else cat({ x: lerp(edge.x, rest.x, part(p, 0.78, 0.97)), y: sill.y }, { pose: p < 0.97 ? 'walk' : 'sit', mouth: carried }, p < 0.97)
    if (p > GRAB && !carried) {
      const pos = arc(at(spot.hole), { x: stand.x + 8, y: stand.y - 16 }, part(p, GRAB, GRAB + 0.06), 4)
      k.at(pos.x, pos.y, () => THINGS[scene.part](k))
    }
    return null
  }

  // The evening long ago: he waits in the rain, is called, and comes in.
  if (scene?.kind === 'past' && p < 0.55) {
    if (p > 0.12) cat(restAt(0), { pose: 'sit' })
    return null
  }
  if (scene?.kind === 'home' || scene?.kind === 'past') {
    const long = scene.kind === 'past'
    if (long) p = part(p, 0.55, 0.9)
    const rest = restAt(long ? 0 : nearness)
    const bed = at(LEFT)
    if (p < 0.3) cat({ x: lerp(rest.x, edge.x, p / 0.3), y: sill.y }, { pose: 'walk' })
    else if (p < 0.5) cat(arc(edge, bed, part(p, 0.3, 0.5), 18), { pose: 'jump' })
    else cat(bed, { pose: p < 0.75 ? 'sit' : 'sleep', calm: p > 0.6 })
    return null
  }
  if (game.cat === 'home') {
    cat(at(LEFT), { pose: 'sleep' })
    return null
  }
  if (game.cat !== 'window') return null

  const rest = restAt(nearness)
  if (scene?.kind === 'return') {
    // He watches for a moment, then leaves with what he got.
    const away = part(p, 0.4, 1)
    k.save(() => {
      k.ctx.globalAlpha = 1 - part(away, 0.85, 1)
      cat({ x: lerp(rest.x, start.x - 2, away), y: sill.y }, { pose: away ? 'walk' : 'sit', calm: !away, mouth }, away > 0)
    })
    return null
  }
  cat(rest, { pose: 'sit', flat: mood.cross > 0, calm: mood.trust > 1, turned: mood.turned, mouth: mood.turned ? null : mouth }, mood.turned)
  return { x: rest.x - 24, y: rest.y - 40, w: 46, h: 44 }
}
