// The cat and the pointer. He looks at it, and if it runs about in front of him for long enough, he has to catch it.
// Everything is in the coordinates of the room. He is never in a hurry to be clicked: going straight to him is not play.
const REACH = 105 // how far he jumps
const ENOUGH = 260 // how far the pointer has to run, within about two seconds
const TIMES = { crouch: 0.75, leap: 0.34, fall: 0.22, hold: 1.5, sulk: 0.9, back: 0.5, lick: 1.8, pat: 0.5 }
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, p) => a + (b - a) * p

export function createHunt(hear = () => {}) {
  let state = 'watch'
  let age = 0
  let run = 0 // how far the pointer has run lately
  let rest = 0 // until he is interested again
  let near = 0 // how long the pointer has been right in front of him
  let before = null
  let from = null
  let to = null
  let left = false
  const go = (next) => { state = next; age = 0 }

  // `home` is where he sits, `floor` how far he can fall, `sill` { x, w }. Returns how he has to be drawn.
  return function update(dt, pointer, { home, floor, sill, play }) {
    age += dt
    rest -= dt
    const moved = pointer && before ? Math.hypot(pointer.x - before.x, pointer.y - before.y) : 0
    before = pointer && { x: pointer.x, y: pointer.y }
    const eyes = { x: home.x + 5, y: home.y - 24 }
    const close = pointer && Math.hypot(pointer.x - eyes.x, pointer.y - eyes.y)
    run = run * Math.exp(-dt * 0.9) + (close !== null && close < REACH ? Math.min(moved, 60) : 0)
    near = close !== null && close < 30 && moved < 1 ? near + dt : 0
    if (!play) { if (state !== 'watch') { go('watch'); rest = 2 } run = 0 }

    if (state === 'watch' && play && pointer && rest < 0) {
      if (run > ENOUGH && close < REACH) { left = pointer.x < home.x; hear('wiggle'); go('crouch') }
      else if (near > 1.6) { left = pointer.x < home.x; near = 0; rest = 2.5; hear('pat'); go('pat') }
    }
    if (state === 'crouch') {
      if (pointer) left = pointer.x < home.x
      if (age > TIMES.crouch) {
        if (!pointer || close > REACH * 1.5) { rest = 2; go('watch') } else {
          from = { ...home }
          to = { x: clamp(pointer.x, home.x - REACH, home.x + REACH), y: Math.min(floor, pointer.y + 12) }
          hear('leap')
          go('leap')
        }
      }
    }
    if (state === 'leap' && age > TIMES.leap) {
      const caught = pointer && Math.hypot(pointer.x - to.x, pointer.y + 12 - to.y) < 26
      const above = to.x > sill.x && to.x < sill.x + sill.w && to.y <= home.y + 1
      from = { ...to, caught }
      to = { x: to.x, y: above ? home.y : floor, caught }
      if (caught) hear('caught')
      go('fall')
    }
    if (state === 'fall' && age > TIMES.fall) { hear('thump'); go(to.caught ? 'hold' : 'sulk') }
    if ((state === 'hold' && age > TIMES.hold) || (state === 'sulk' && age > TIMES.sulk)) {
      from = { x: to.x, y: to.y }
      left = home.x < from.x
      go('back')
    }
    if (state === 'back' && age > TIMES.back) { left = false; run = 0; rest = 5; go('lick') }
    if ((state === 'lick' || state === 'pat') && age > TIMES[state]) { left = false; go('watch') }

    const p = clamp(age / (TIMES[state] ?? 1))
    const look = pointer ? { x: clamp((pointer.x - eyes.x) / 60, -1, 1), y: clamp((pointer.y - eyes.y) / 60, -1, 1) } : null
    const hop = (a, b, height) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) - Math.sin(p * Math.PI) * height })
    const wide = Math.min(1, run / ENOUGH) // his pupils
    switch (state) {
      case 'crouch': return { pos: home, pose: 'crouch', left, wide: 1, p }
      case 'leap': return { pos: hop(from, to, 8), pose: 'pounce', left, angle: clamp(Math.atan2(to.y - from.y, Math.abs(to.x - from.x) + 1), -0.9, 0.7), wide: 1 }
      case 'fall': return { pos: { x: to.x, y: lerp(from.y, to.y, p * p) }, pose: 'pounce', left, wide: 1, caught: to.caught }
      case 'hold': return { pos: { x: to.x, y: to.y }, pose: 'hold', left, wide: 1, caught: true }
      case 'sulk': return { pos: { x: to.x, y: to.y }, pose: 'sit', left: !left, calm: true }
      case 'back': return { pos: hop(from, home, 20), pose: 'jump', left }
      case 'lick': return { pos: home, pose: 'lick', left: false }
      case 'pat': return { pos: home, pose: 'sit', left, paw: pointer && { x: Math.abs(pointer.x - home.x), y: pointer.y - home.y, p: Math.sin(p * Math.PI) }, look, wide: 1 }
      default: return { pos: home, pose: 'sit', look, wide }
    }
  }
}
