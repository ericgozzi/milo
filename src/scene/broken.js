// What a missing part does to the whole room:
//   lamp     nothing is what it is called, and everything on the walls hangs loose (see room.js and machine.js)
//   gear     time runs slowly, and leaves traces
//   tube     the room is the wrong way round
//   antenna  bad reception
//   reel     the room forgets itself; whatever you point at comes back to it
// With reduced motion, only the wrong names and the mirror remain. Nothing here flashes, and the light always stays on.
import { INK, RED, WHITE } from './kit.js'

const PARTS = ['lamp', 'gear', 'tube', 'antenna', 'reel']
const clamp = (v) => Math.min(1, Math.max(0, v))
const noise = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const DETAIL = 2 // pixels of the eraser's layer for each unit of the room

export function createBroken(hear = () => {}) {
  const much = Object.fromEntries(PARTS.map((part) => [part, 0]))
  const ghost = document.createElement('canvas')
  const white = document.createElement('canvas')
  let rub = null // the eraser's way: { x, y, age, seed }
  let pause = 0
  let worn = 0
  let seed = 0

  return {
    much,
    update(dt, missing, still) {
      for (const part of PARTS) much[part] = still ? Number(missing === part) : clamp(much[part] + (missing === part ? dt / 0.9 : -dt / 0.6))
    },
    // How far the things on the walls have come loose, at `t`: an angle for each of them
    loose(t, i) { const b = much.lamp; return b * ([0.1, -0.13, 0.17, -0.06][i] + Math.sin(t * 1.7 + i * 2) * 0.045) + Math.sin(b * Math.PI) * Math.sin(t * 13 + i) * 0.1 },
    // How fast time goes
    get pace() { return 1 - 0.78 * much.gear },
    // 1, or -1 in the mirror; in between, the room turns like a sheet of paper.
    get mirror() { const p = much.tube; return Math.cos(p * p * (3 - 2 * p) * Math.PI) },

    // Wipes the room, but not the cat. In the coordinates of the room.
    erase(k, w, h, dt, pointer, still) {
      const b = much.reel
      if (!b || still) { white.width = 0; rub = null; return }
      const [pw, ph] = [Math.round(w * DETAIL), Math.round(h * DETAIL)]
      const c = white.getContext('2d')
      if (white.width !== pw || white.height !== ph) Object.assign(white, { width: pw, height: ph })
      c.setTransform(DETAIL, 0, 0, DETAIL, 0, 0)
      // Old wiping wears off, so that there is always something left to see.
      c.globalCompositeOperation = 'destination-out'
      worn += dt
      if (worn > 1) {
        worn = 0
        c.fillStyle = 'rgba(0,0,0,0.03)'
        c.fillRect(0, 0, w, h)
      }
      if (pointer) {
        const g = c.createRadialGradient(pointer.x, pointer.y, 8, pointer.x, pointer.y, 34)
        g.addColorStop(0, 'rgba(0,0,0,0.3)')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = g
        c.fillRect(pointer.x - 34, pointer.y - 34, 68, 68)
      }
      c.globalCompositeOperation = 'source-over'
      pause -= dt * (w * h) / 80000
      if (!rub && pause < 0) {
        rub = { x: 20 + noise(++seed) * (w - 70), y: 8 + noise(seed + 0.5) * (h - 45), age: 0 }
        hear('rub')
      }
      if (rub) {
        const at = (age) => [rub.x + age * 34 + Math.sin(age * 15) * 13, rub.y + 13 - Math.cos(age * 15) * 13]
        c.strokeStyle = WHITE
        c.lineWidth = 15
        c.lineCap = 'round'
        c.beginPath()
        for (let i = 0; i <= 4; i++) c.lineTo(...at(rub.age + (dt * i) / 4))
        c.stroke()
        rub.age += dt
      }
      k.save(() => { k.ctx.globalAlpha = b; k.ctx.drawImage(white, 0, 0, w, h) })
      if (rub) {
        const [x, y] = [rub.x + rub.age * 34 + Math.sin(rub.age * 15) * 13, rub.y + 13 - Math.cos(rub.age * 15) * 13]
        k.at(x, y, () => { k.box(-5, -9, 10, 16, WHITE, 2, 1.2); k.box(-5, -9, 10, 6, RED, [2, 2, 0, 0], 1.2) }, 0.5, b)
        if (rub.age > 1.2) { rub = null; pause = 1 }
      }
    },

    // Over the finished picture, in the coordinates of the screen: `w` × `h` units, `scale` pixels each.
    cover(k, el, w, h, scale, t, still) {
      const { ctx } = k
      if (much.antenna && !still) {
        const b = much.antenna
        const slow = Math.floor(t * 7)
        const strip = (y, tall, dx) => {
          const [sy, sh] = [Math.max(0, Math.round(y * scale)), Math.round(tall * scale)]
          if (sy + sh <= el.height && sh > 0) ctx.drawImage(el, 0, sy, el.width, sh, dx, sy / scale, w, sh / scale)
        }
        for (let i = 0; i < 5; i++) strip(noise(slow + i * 9.7) * h, 2 + noise(slow * 3 + i) * 7, (noise(slow * 5 + i) - 0.5) * 16 * b)
        // A wave that travels down the picture
        const roll = ((t * 24) % (h + 60)) - 30
        for (let i = 0; i < 10; i++) strip(roll + i * 3, 3, Math.sin((i / 9) * Math.PI) * 15 * b * (i % 2 ? 1 : 0.75))
        const grain = Math.floor(t * 14)
        for (let i = 0; i < 150 * b; i++) {
          const inRoll = i % 3 === 0
          const y = inRoll ? roll + noise(grain + i * 3.1) * 32 : noise(grain * 1.7 + i * 5.3) * h
          ctx.fillStyle = i % 2 ? INK : WHITE
          ctx.fillRect(noise(grain + i * 7.7) * w, y, 1.5 + noise(i) * 7, 0.8)
        }
      }

      if (much.gear && !still) {
        if (ghost.width === el.width && ghost.height === el.height) k.save(() => { ctx.globalAlpha = 0.42 * much.gear; ctx.drawImage(ghost, 0, 0, w, h) })
        else Object.assign(ghost, { width: el.width, height: el.height })
        const g = ghost.getContext('2d')
        g.drawImage(el, 0, 0)
      } else ghost.width = 0
    },
  }
}
