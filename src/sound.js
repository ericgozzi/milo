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
  out.connect(water).connect(ctx.destination)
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
  glide(out.gain, sound.on && doc.entered && !doc.quiet && !document.hidden ? 0.8 : 0, 0.3)
  glide(purr.gain, game.cat === 'home' ? 0.5 : doc.talk === 'cat' && game.mood.trust > 1 ? 0.9 : 0)
  glide(water.frequency, doc.inside === 'cat' ? 420 : 18000)
}

const heard = () => sound.on && ctx && doc.entered && !doc.quiet && !document.hidden

// A short burst of noise
function hit({ at = 0, frequency, Q = 1, gain, length, type = 'bandpass' }) {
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
const play = (name, ...given) => { if (heard()) SOUNDS[name](...given) }

// The clock never stops, so this runs on the real second.
function ticking() {
  setTimeout(() => {
    play('tick', doc.talk === 'clock')
    ticking()
  }, 1000 - (Date.now() % 1000))
}

// Opening the door is a click, so from then on the browser allows sound.
watch(() => doc.entered, (entered) => { if (entered && sound.on) start() }, { flush: 'sync' })
watch([() => doc.entered, () => doc.quiet, () => doc.talk, () => doc.inside, () => game.scene, () => game.cat, () => game.mood.trust], mix)
document.addEventListener('visibilitychange', mix)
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
setInterval(() => { if (game.missing && !game.scene && !doc.busy && atMachine()) play('fault', game.missing) }, 9000)
watch(() => game.scene, (scene) => {
  if (scene?.kind === 'theft') setTimeout(() => { if (game.scene === scene) play('breaks', scene.part) }, THEFT_MS * GRAB)
})
watch(() => game.scene?.kind, (kind) => { if (kind) play({ theft: 'steps', return: 'back', past: 'strike' }[kind] ?? 'tick') })
