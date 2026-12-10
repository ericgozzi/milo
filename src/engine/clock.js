// The clock on the wall. He is precise, proud, and only goes forwards.
// When the tape has lost a name, he has to be talked into going back to the evening when it was said:
//   why   tell him for whom
//   how   bring him the lever from “The Time Machine”
//   set   turn his hands to the right time
// Every answer carries a `thought`: the questions he asked himself, in order, as [question, yes].
import { toClauses } from './text.js'

export const EVENING = 7 * 60 + 10 // ten past seven, in minutes after twelve
const CLOSE = 4
const HALF_DAY = 12 * 60

const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven']
const AMOUNTS = { quarter: 15, half: 30, twenty: 20, 'twenty-five': 25 }
const FOR_WHOM = /\b(cat|joseph|somebody|someone|friend|alone|lonely|lost|name|called|voice|home|miss|misses|remember|love|loved|him)\b/
const BACK = /\b(back|backwards?|past|reverse|rewind|earlier|before|yesterday|return|turn|time travel)\b/

const pad = (n) => String(n).padStart(2, '0')
// 430 → “7:10”
export const asTime = (minutes) => `${Math.floor(minutes / 60) || 12}:${pad(Math.floor(minutes % 60))}`

const number = (word) => {
  if (/^\d+$/.test(word)) return Number(word)
  if (word in AMOUNTS) return AMOUNTS[word]
  const hour = HOURS.indexOf(word)
  return hour < 0 ? null : hour || 12
}

// “7:10”, “19.10”, “ten past seven”, “quarter to eight”, “seven” → minutes after twelve, or null
export function readTime(input) {
  const line = input.toLowerCase()
  const words = (line.match(/[a-z]+(?:-[a-z]+)?|\d+/g) ?? []).filter((w) => !['a', 'minutes', 'minute', 'o', 'clock', 'the'].includes(w))
  const join = words.findIndex((w) => ['past', 'after', 'to'].includes(w))
  if (join > 0) {
    const [m, h] = [number(words[join - 1]), number(words[join + 1] ?? '')]
    if (m !== null && h !== null) return ((h % 12) * 60 + (words[join] === 'to' ? -m : m) + HALF_DAY) % HALF_DAY
  }
  const digits = line.match(/\b(\d{1,2})(?:\s*[:.h]\s*(\d{2}))?\b/)
  if (digits && Number(digits[1]) < 25 && Number(digits[2] ?? 0) < 60) return (Number(digits[1]) % 12) * 60 + Number(digits[2] ?? 0)
  const hour = words.map((w) => HOURS.indexOf(w)).find((i) => i >= 0)
  return hour === undefined ? null : hour * 60
}

const CHAT = [
  'Tick.',
  'I have said “tick” more than a billion times. Nobody has ever answered “tock”.',
  'You have just used four seconds. I hope that they were good ones.',
  'The machine thinks. I count. One of us is never wrong.',
  'The picture next to me changes when nobody looks. I have reported it.',
]

export function createClock() {
  let step = 'why'
  let tries = 0
  const used = {}
  const next = (id, list) => list[(used[id] = (used[id] ?? -1) + 1) % list.length]
  let asked = []
  const say = (text, note, more) => ({ text, note, step, done: false, thought: asked.length ? { tests: asked, step } : null, ...more })
  const ask = (question, yes) => {
    asked.push([question, Boolean(yes)])
    return yes
  }

  // `quest` is true once the tape is back and its name is missing. `now` is the real time, such as “14:03”.
  function respond(input, { quest = false, now = '' } = {}) {
    const line = toClauses(input).flat().map((w) => w.norm).join(' ')
    asked = []
    if (step === 'done' && ask('Have I already done it?', true)) return say(next('after', ['He said “Joseph”. I am a clock and not a gossip, but he said “Joseph”.', 'Do not ask me to do that again. I was dizzy for a whole minute.']))
    if (step === 'set') {
      const minutes = readTime(input)
      ask('Is it an hour?', minutes !== null)
      return minutes === null ? say('My hands are loose. Turn them, or tell me a time.') : say('', undefined, { minutes })
    }
    if (step === 'how') {
      ask('Do I have a lever for backwards?', false)
      return say(next('how', [
        'I have no lever for backwards. Nobody thought that it would be needed.',
        'There was a gentleman who had one. He travelled with it. He left in a hurry, before he arrived.',
        'He built a machine for it, and then there was a book about the machine. Ask the bookcase.',
      ]), 'His pendulum hesitates.')
    }
    if (quest && ask('Is it for somebody?', FOR_WHOM.test(line))) {
      step = 'how'
      return say('So it is for somebody. A cat. I struck seven for him on every one of those evenings, and he looked up each time. Very well, I would do it. But I am built to go one way. I have no lever for the other.', 'His pendulum hesitates.')
    }
    if (ask('Does it want to go backwards?', BACK.test(line))) {
      return say(next('back', quest
        ? ['Back? Everybody wants to go back. Nobody can tell me for whom.', 'It is against everything that I stand for. Give me a reason. A person, not a wish.', 'Who is it for? Say it, and I will think about it for exactly one second.']
        : ['I go forwards. It is a matter of principle.', 'No. And you will thank me on Monday.']), 'He ticks a little louder.')
    }
    if (ask('Does it ask for the time?', /\b(time|late|hour|clock|when)\b/.test(line))) return say(next('time', [`It is ${now}. It will not be ${now} for long.`, `It is ${now}. That is all I have to say, and I say it all day.`]))
    ask('Is it time to say “tick”?', true)
    return say(next('chat', CHAT))
  }

  // Something is held up to him.
  function take(item) {
    asked = []
    if (!ask('Is it a lever?', item === 'lever')) return say('I have no pocket for that. I have no pockets.')
    if (!ask('Do I know who it is for?', step !== 'why')) return say('A lever. And for whom would I turn back? Tell me that first.', 'He looks at it, and then straight ahead.')
    step = 'set'
    return say('Oh. That tickles. Now my hands are loose. Put them where they should be, and be gentle around twelve.', 'The white lever clicks into place under his face. You can turn the hands, or tell him a time.', { done: true })
  }

  // His hands have been turned. `minutes` is counted from twelve o'clock.
  function turnTo(minutes) {
    if (step !== 'set') return null
    tries++
    asked = []
    const off = ((minutes - EVENING + HALF_DAY * 1.5) % HALF_DAY) - HALF_DAY / 2
    const time = asTime(minutes)
    if (ask(`Does somebody call at ${time}?`, Math.abs(off) <= CLOSE)) {
      step = 'done'
      return say(`${time}. Hold on to the curtains.`, 'He starts to tick the other way.', { done: true })
    }
    if (Math.abs(off) <= 60) return say(off < 0 ? `${time}. Nearly. He is still looking for his coat.` : `${time}. A little late. The window has just been closed.`, 'You smell rain for a moment.')
    const miss = tries >= 3
      ? 'No. The machine heard me strike, that evening. And the cat will tell you that the man was never on time.'
      : next('miss', ['An empty room, and dust. Nobody calls anybody.', 'Somebody is watering the plant. It is the wrong hour.'])
    return say(`${time}. ${miss}`, 'Nothing happens.')
  }

  return {
    opening: say('Yes? You are standing in front of the time.', 'The clock does not turn around. He is already facing you.'),
    respond, take, turnTo,
  }
}
