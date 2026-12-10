// The sounds of the room. All of them are made here, out of noise and a few waves; there are no recordings.
// Off until somebody switches them on, and silent after a crisis.
import { reactive, watch } from 'vue'
import { doc } from './doc.js'
import { game, THEFT_MS } from './game.js'
import { GRAB } from './scene/cat.js'

const KEY = 'milo:sound'
const read = () => { try { return localStorage.getItem(KEY) === 'on' } catch { return false } }
export const sound = reactive({ on: read() })

let ctx
let out // everything goes through here
let water // muffles the room while you are inside the cat
let broken // changes everything that can be heard, as long as a part is missing
let slow = 1 // without the wheel, every sound is lower and longer
let noise
let purr

export function setSound(on) {
  sound.on = on
  try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* for this visit only */ }
  if (on) start()
  mix()
}

function start() {
  if (ctx) return ctx.resume()
  ctx = new AudioContext()
  out = new GainNode(ctx, { gain: 0 })
  water = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 18000 })
  water.connect(ctx.destination)
  // A thin radio without the antenna, and a worn tape without the reel
  const radio = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 10 })
  const tape = new DelayNode(ctx, { delayTime: 0.02 })
  const wow = new GainNode(ctx, { gain: 0 })
  const hand = new OscillatorNode(ctx, { frequency: 1.7 })
  hand.connect(wow).connect(tape.delayTime)
  hand.start()
  out.connect(radio).connect(tape).connect(water)
  // An answer from behind the mirror without the tube
  const echo = new GainNode(ctx, { gain: 0 })
  const far = new DelayNode(ctx, { delayTime: 0.27 })
  const again = new GainNode(ctx, { gain: 0.5 })
  tape.connect(echo).connect(far).connect(water)
  far.connect(again).connect(far)
  broken = { radio: radio.frequency, wow: wow.gain, echo: echo.gain }
  noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  // Purring is a low rumble that beats 24 times a second.
  purr = new GainNode(ctx, { gain: 0 })
  const rumble = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true })
  const beat = new GainNode(ctx, { gain: 0.5 })
  rumble.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 190 })).connect(beat).connect(purr).connect(out)
  rumble.start()
  const pulse = new OscillatorNode(ctx, { frequency: 24 })
  pulse.connect(new GainNode(ctx, { gain: 0.5 })).connect(beat.gain)
  pulse.start()
  ticking()
}

const glide = (param, value, seconds = 0.6) => param.setTargetAtTime(value, ctx.currentTime, seconds / 3)

// What can be heard all the time
function mix() {
  if (!ctx) return
  glide(out.gain, sound.on && doc.opened !== null && !doc.quiet && !document.hidden ? 0.8 : 0, 0.3)
  glide(purr.gain, game.cat === 'home' ? 0.5 : doc.talk === 'cat' && game.mood.trust > 1 ? 0.9 : 0)
  glide(water.frequency, doc.inside === 'cat' ? 420 : 18000)
  glide(broken.radio, game.missing === 'antenna' ? 1100 : 10)
  glide(broken.wow, game.missing === 'reel' ? 0.006 : 0)
  glide(broken.echo, game.missing === 'tube' ? 0.6 : 0)
  slow = game.missing === 'gear' ? 0.55 : 1
}

const heard = () => sound.on && ctx && doc.opened !== null && !doc.quiet && !document.hidden

// A short burst of noise
function hit({ at = 0, frequency, Q = 1, gain, length, type = 'bandpass' }) {
  ;[at, length, frequency] = [at / slow, length / slow, frequency * slow]
  const when = ctx.currentTime + at
  const level = new GainNode(ctx, { gain: 0 })
  level.gain.setValueAtTime(gain, when)
  level.gain.exponentialRampToValueAtTime(0.0001, when + length)
  const source = new AudioBufferSourceNode(ctx, { buffer: noise })
  source.connect(new BiquadFilterNode(ctx, { type, frequency, Q })).connect(level).connect(out)
  source.start(when, Math.random() * 2, length)
}
// A wave that can glide to another pitch
function tone({ at = 0, frequency, to = frequency, gain, length, type = 'sine' }) {
  ;[at, length, frequency, to] = [at / slow, length / slow, frequency * slow, to * slow]
  const when = ctx.currentTime + at
  const level = new GainNode(ctx, { gain: 0 })
  level.gain.setValueAtTime(0, when)
  level.gain.linearRampToValueAtTime(gain, when + 0.008)
  level.gain.exponentialRampToValueAtTime(0.0001, when + length)
  const wave = new OscillatorNode(ctx, { type, frequency })
  wave.frequency.setValueAtTime(frequency, when)
  wave.frequency.exponentialRampToValueAtTime(to, when + length)
  wave.connect(level).connect(out)
  wave.start(when)
  wave.stop(when + length)
}

// What is wrong with the machine, as long as a part is missing. Each part has its own way of not being there.
const FAULTS = {
  // A bad contact: it buzzes, and goes out
  lamp: () => { for (const [at, length] of [[0, 0.09], [0.16, 0.05], [0.28, 0.3]]) { tone({ at, frequency: 100, gain: 0.07, length, type: 'square' }); hit({ at, frequency: 5200, gain: 0.07, length: 0.03 }) } },
  // Teeth that meet nothing, slower and slower
  gear: () => { for (let i = 0; i < 9; i++) hit({ at: i * 0.07 + i * i * 0.011, frequency: 520 - i * 35, Q: 5, gain: 0.75, length: 0.07 }); tone({ frequency: 130, to: 34, gain: 0.1, length: 1.6, type: 'sawtooth' }) },
  // Signals that take the wrong way
  tube: () => [880, 220, 660, 165, 990, 330, 110].forEach((frequency, i) => tone({ at: i * 0.07, frequency, to: frequency * (i % 2 ? 1.5 : 0.6), gain: 0.05, length: 0.08, type: 'square' })),
  // Between two stations
  antenna: () => { for (let i = 0; i < 5; i++) hit({ at: i * 0.19, frequency: 1400 + ((i * 7) % 5) * 700, Q: 0.7, gain: 0.16, length: 0.24 }); tone({ frequency: 2300, to: 640, gain: 0.03, length: 1.1 }) },
  // A tape that gets stuck
  reel: () => { for (const n of [1, 1.26, 1.5]) tone({ frequency: 330 * n, to: 84 * n, gain: 0.05, length: 1.5, type: 'triangle' }); for (let i = 0; i < 10; i++) hit({ at: 1.2 + i * 0.045, frequency: 1900, Q: 3, gain: 0.14, length: 0.03 }) },
}

const SOUNDS = {
  fault: (part) => FAULTS[part]?.(),
  // Something is pulled out: a crack, metal on the floor, sparks, and then the power goes down.
  breaks: (part) => {
    hit({ frequency: 900, Q: 0.4, gain: 0.8, length: 0.16 })
    tone({ frequency: 95, to: 40, gain: 0.4, length: 0.35 })
    ;[[0.1, 1], [0.34, 1.19], [0.5, 1.07], [0.6, 1.3]].forEach(([at, n], i) => { for (const m of [1, 2.76, 5.4]) tone({ at, frequency: 610 * n * m, gain: 0.09 / m / (i + 1), length: 0.5 / m ** 0.5 }) })
    for (const at of [0.22, 0.41, 0.47, 0.83, 0.9, 1.3]) hit({ at, frequency: 6200, Q: 0.6, gain: 0.3, length: 0.045, type: 'highpass' })
    tone({ at: 0.25, frequency: 420, to: 32, gain: 0.14, length: 2.1, type: 'sawtooth' })
    setTimeout(() => play('fault', part), 2500)
  },
  tick: (near) => hit({ frequency: new Date().getSeconds() % 2 ? 2100 : 1700, Q: 9, gain: near ? 1.5 : 0.4, length: 0.05 }),
  key: () => hit({ frequency: 3200, Q: 1.2, gain: 0.07, length: 0.03 }),
  letter: () => { hit({ frequency: 1300, Q: 2, gain: 0.16, length: 0.035 }); tone({ frequency: 150, gain: 0.03, length: 0.04, type: 'square' }) },
  scratch: () => hit({ frequency: 5200, Q: 0.8, gain: 0.025, length: 0.06 }),
  drop: () => tone({ frequency: 500 + (doc.printing.text.length % 7) * 70, gain: 0.05, length: 0.09 }),
  page: () => { hit({ frequency: 2400, Q: 0.5, gain: 0.12, length: 0.28 }); hit({ at: 0.12, frequency: 3800, Q: 0.5, gain: 0.08, length: 0.22 }) },
  steps: () => { for (let i = 0; i < 8; i++) hit({ at: i * 0.24, frequency: 240, Q: 2, gain: 0.3, length: 0.07 }) },
  // The part clicks into place, the power comes up, and the machine is happy.
  back: () => { hit({ at: 0.5, frequency: 700, Q: 2, gain: 0.7, length: 0.09 }); tone({ at: 0.55, frequency: 45, to: 240, gain: 0.09, length: 0.8, type: 'sawtooth' }); SOUNDS.chime() },
  chime: () => [392, 494, 587, 784].forEach((frequency, i) => tone({ at: 1.3 + i * 0.13, frequency, gain: 0.1, length: 0.9, type: 'triangle' })),
  strike: () => {
    for (let i = 0; i < 7; i++) for (const [n, gain] of [[1, 0.16], [2, 0.1], [2.4, 0.07], [3.01, 0.05], [4.2, 0.03]]) tone({ at: 0.3 + i * 0.62, frequency: 196 * n, gain, length: 2.6 / n ** 0.5 })
  },
  // Pens on paper, all at once and then fewer
  pens: () => { for (let i = 0; i < 46; i++) hit({ at: 0.5 + 2.6 * (i / 46) ** 1.3, frequency: 2600 + ((i * 53) % 17) * 170, Q: 1.6, gain: 0.1 * (1 - i / 60), length: 0.09 + ((i * 7) % 5) * 0.03 }) },
  // Into a head, or out of it
  dive: (into) => { tone({ frequency: into ? 70 : 520, to: into ? 620 : 60, gain: 0.13, length: into ? 1 : 0.6 }); for (let i = 0; i < 6; i++) hit({ at: i * 0.09, frequency: into ? 300 * 1.6 ** i : 3200 / 1.6 ** i, Q: 0.8, gain: 0.16, length: 0.22 }) },
  // What the room does when it breaks; see scene/broken.js
  lost: (part) => ({
    // Nails come out, and things start to swing.
    lamp: () => { for (const at of [0, 0.17, 0.4, 0.52]) hit({ at, frequency: 760, Q: 3, gain: 0.6, length: 0.06 }); for (let i = 0; i < 4; i++) tone({ at: 0.5 + i * 0.42, frequency: 310 + (i % 2) * 70, to: 250 + (i % 2) * 120, gain: 0.035, length: 0.34, type: 'sawtooth' }) },
    gear: () => { for (let i = 0; i < 12; i++) hit({ at: i * 0.05 + i * i * 0.012, frequency: 900 - i * 55, Q: 6, gain: 0.6, length: 0.06 }) },
    tube: () => { tone({ frequency: 180, to: 720, gain: 0.12, length: 0.45, type: 'triangle' }); tone({ at: 0.45, frequency: 720, to: 180, gain: 0.12, length: 0.45, type: 'triangle' }) },
    antenna: () => { tone({ frequency: 300, to: 3200, gain: 0.06, length: 0.9 }); tone({ at: 0.7, frequency: 2600, to: 900, gain: 0.05, length: 0.7 }); hit({ at: 0.2, frequency: 2600, Q: 0.4, gain: 0.25, length: 1.3 }) },
    reel: () => { for (let i = 0; i < 22; i++) tone({ at: i * 0.045, frequency: 500 + ((i * 311) % 900), to: 300 + ((i * 173) % 700), gain: 0.05, length: 0.06, type: 'sawtooth' }) },
  })[part]?.(),
  rub: () => { for (let i = 0; i < 7; i++) hit({ at: i * 0.17, frequency: i % 2 ? 900 : 1250, Q: 0.9, gain: 0.13, length: 0.16 }) },
  rustle: () => { hit({ frequency: 3400, Q: 0.6, gain: 0.07, length: 0.12 }); hit({ at: 0.07, frequency: 2300, Q: 0.6, gain: 0.05, length: 0.1 }) },
  // The cat at play
  wiggle: () => { for (let i = 0; i < 5; i++) hit({ at: 0.2 + i * 0.1, frequency: 700, Q: 1.5, gain: 0.07, length: 0.05 }) },
  leap: () => { tone({ frequency: 520, to: 880, gain: 0.08, length: 0.16, type: 'sawtooth' }); hit({ frequency: 1500, Q: 0.5, gain: 0.12, length: 0.25 }) },
  thump: () => { tone({ frequency: 120, to: 55, gain: 0.35, length: 0.14 }); hit({ frequency: 300, Q: 1, gain: 0.3, length: 0.07 }) },
  caught: () => { for (let i = 0; i < 6; i++) tone({ at: i * 0.035, frequency: 560 + i * 34, gain: 0.06, length: 0.045, type: 'sawtooth' }) },
  pat: () => { hit({ at: 0.2, frequency: 480, Q: 1, gain: 0.25, length: 0.06 }) },
  // The report
  row: () => { for (let i = 0; i < 4; i++) hit({ at: i * 0.022, frequency: 1500 + ((i * 7) % 3) * 260, Q: 2, gain: 0.13, length: 0.025 }); tone({ at: 0.09, frequency: 95, gain: 0.07, length: 0.05, type: 'square' }) },
  stamp: () => { tone({ frequency: 140, to: 48, gain: 0.6, length: 0.22 }); hit({ frequency: 420, Q: 0.8, gain: 0.7, length: 0.1 }) },
  hiss: () => hit({ frequency: 4600, Q: 0.6, gain: 0.22, length: 0.7, type: 'highpass' }),
  meow: (length) => {
    const now = ctx.currentTime
    const long = 0.4 + Math.min(0.5, length / 260)
    const voice = new OscillatorNode(ctx, { type: 'sawtooth' })
    voice.frequency.setValueCurveAtTime([430, 640, 700, 610, 420], now, long)
    const mouth = new BiquadFilterNode(ctx, { type: 'bandpass', Q: 3.5 })
    mouth.frequency.setValueCurveAtTime([700, 1500, 2000, 1300, 700], now, long)
    const level = new GainNode(ctx, { gain: 0 })
    level.gain.setValueCurveAtTime([0, 0.17, 0.2, 0.13, 0], now, long)
    voice.connect(mouth).connect(level).connect(out)
    voice.start(now)
    voice.stop(now + long)
  },
}
export const play = (name, ...given) => { if (heard()) SOUNDS[name](...given) }

// The clock never stops, so this runs on the real second.
function ticking() {
  setTimeout(() => {
    play('tick', doc.talk === 'clock')
    ticking()
  }, 1000 - (Date.now() % 1000))
}

// Opening the door is a click, so from then on the browser allows sound.
watch(() => doc.opened, (opened) => { if (opened !== null && sound.on) { start(); mix() } }, { flush: 'sync' })
watch([() => doc.opened, () => doc.quiet, () => doc.talk, () => doc.inside, () => game.scene, () => game.cat, () => game.mood.trust, () => game.missing], mix)
document.addEventListener('visibilitychange', mix)
watch(() => doc.opened, (opened) => { if (opened > 0) play('pens') })
watch(() => doc.inside, (inside) => { if (doc.entered && !doc.quiet) play('dive', Boolean(inside)) })
watch(() => doc.keyCode, (code) => { if (code) play('key') })
watch(() => doc.printing?.text.length, (n, before) => {
  if (!n || n % 2 || n < before) return
  play({ milo: 'letter', book: 'scratch', blot: 'drop', clock: 'letter', cat: 'scratch' }[doc.talk])
})
watch(() => game.lines.cat.length, () => {
  const line = game.lines.cat.at(-1)
  if (line && !line.me && doc.talk === 'cat') play(game.mood.cross ? 'hiss' : 'meow', line.text.length)
})
watch(() => [game.openedAt, doc.talk], () => { if (doc.talk === 'book') play('page') })
// A broken machine is heard whenever it has to work, and now and then in between.
const atMachine = () => doc.talk === 'milo' && (!doc.inside || doc.inside === 'milo')
watch(() => doc.stage, (stage) => { if (stage === 'input' && game.missing) play('fault', game.missing) })
watch(() => doc.printing, (now, before) => { if (!now && before && doc.turns.at(-1)?.stalled && doc.talk === 'milo') play('fault', 'gear') })
watch(() => game.missing, (part) => { if (part) play('lost', part) })
setInterval(() => { if (game.missing && !game.scene && !doc.busy && atMachine()) play('fault', game.missing) }, 9000)
watch(() => game.scene, (scene) => {
  if (scene?.kind === 'theft') setTimeout(() => { if (game.scene === scene) play('breaks', scene.part) }, THEFT_MS * GRAB)
})
watch(() => game.scene?.kind, (kind) => { if (kind) play({ theft: 'steps', return: 'back', past: 'strike' }[kind] ?? 'tick') })
