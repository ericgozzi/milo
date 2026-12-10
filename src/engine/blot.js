// The picture on the wall. It has nothing to say about itself: it becomes whatever you see in it.
// Every answer carries a `thought`: what you saw, and how often you have looked. The ink is made from the letters; see scene/blot.js.
import { reflect } from './reflect.js'
import { toClauses } from './text.js'

const CARDS = 10 // as many as Rorschach had

const LEAD = /^(well|maybe|perhaps|probably|now|yes|no|hm+|i (can |could |just |still |only )*(see|saw|think|guess|believe|recognise|recognize)( of)?|you (look|looked) like|you are|(it|this|that|he|she) (is|was|could be|might be|may be)|(it |this |that )?(looks?|looked|seems?|feels?) (to be |a bit |a little )*(like|as if)?|there (is|are)|it reminds me of|reminds me of|something like|like|just|only)( |$)/
const ASKS = /^(what|who|why|how|when|where|which|are|do|does|did|can|could|is|will|would) /
const NOTHING = /\b(nothing|ink|blots?|spots?|stains?|do not know|no idea|not sure|paint)\b/

// First match wins. Each list is used in rotation, and {x} is what you saw.
const SIGHTS = [
  { test: /\b(cats?|kitten)\b/, lines: ['“{x}”. He walks past every evening and never looks at me either.', '“{x}”. The man with the hat always saw that. Every time. He smiled, and then he looked at the window.'] },
  { test: /\b(man|hat|coat)\b/, lines: ['“{x}”. Someone like that used to stand where you stand. He also held his head like this.'] },
  { test: /\b(mother|father|mum|mom|dad|sister|brother|wife|husband|son|daughter|family|grandmother|grandfather|friend)\b/, lines: ['“{x}”. I do not do portraits. That one came out of you.', '“{x}”. Is it a good likeness? I have never met anybody.'] },
  { test: /\b(bats?|butterfl\w+|moths?|birds?|angels?|wings?|bees?|fly|insects?)\b/, lines: ['“{x}”. Everybody gives me wings. Nobody opens the window.', '“{x}”. Yes. I felt something unfold.'] },
  { test: /\b(faces?|masks?|eyes?|people|persons?|woman|women|men|child|children|twins|clowns?)\b/, lines: ['“{x}”. Is it looking at you, or past you?', '“{x}”. There are always two of them, if you look. I was folded.'] },
  { test: /\b(monsters?|devils?|demons?|skulls?|ghosts?|blood|death|dead|bones?|dark\w*|shadows?|spiders?|fire)\b/, lines: ['“{x}”. It is only ink. But you did not say ink.', '“{x}”. And still you are standing quite close.'] },
  { test: /\b(machines?|robots?|computers?|mi-?lo|clocks?|books?)\b/, lines: ['“{x}”. You have been in this room for too long.'] },
]
const ANY = [
  '“{x}”. Then that is what I am now.',
  '“{x}”. A moment ago I was something else. Look again.',
  '“{x}”. I would not have thought of that. I do not think of anything.',
  '“{x}”. Which side of it do you like better? They are the same.',
  '“{x}”. Good. That is also what it was when nobody was here.',
]
// When you ask, instead of looking.
const TALK = [
  { test: /\b(mi-?lo|machine)\b/, lines: ['Mi-Lo asks what you see. I never ask. I am what you see.'] },
  { test: /\bclock\b/, lines: ['He has reported me for moving. I did move. He counts, I change. We are neighbours.'] },
  { test: /\bcat\b/, lines: ['Is there one? I only see whoever is looking at me.'] },
  { test: /^why\b/, lines: ['That is the machine’s question. Mine is shorter: what?', 'Because somebody folded a wet sheet of paper. It is not a deep story.'] },
  { test: /\b(are|is) (you|this|that|it)\b|\bname\b/, lines: ['I am a spot that somebody folded. You are the interesting half.', 'Whatever you said last.', 'Ink. The rest is yours.'] },
  { test: /\bi\b|\bme\b|\bmy\b/, lines: ['I cannot see you. I can only see what you see.'] },
]
const DODGE = ['Do not ask. Look.', 'I have no answers. I have two halves.', 'You are talking to a stain. That is all right. But tell me what it is.']

export function createBlot() {
  const used = {}
  const seen = []
  const next = (id, list) => list[(used[id] = (used[id] ?? -1) + 1) % list.length]
  const say = (text, note, thing = null) => ({ text, note, seen: thing, thought: { seen: thing, card: seen.length } })

  function respond(input) {
    const clause = toClauses(input)[0] ?? []
    const line = toClauses(input).flat().map((w) => w.norm).join(' ')
    if (/[?]\s*$/.test(input) || ASKS.test(line)) {
      const topic = TALK.find((t) => t.test.test(line))
      return say(topic ? next(`talk:${TALK.indexOf(topic)}`, topic.lines) : next('dodge', DODGE))
    }
    if (!clause.length) return say('Take your time. I am not going anywhere.')

    // What is left when “I think it looks like” has been taken away, in the picture's words
    const mirrored = reflect(clause).map((w) => w.to)
    const norms = clause.map((w) => w.norm)
    let rest = norms.join(' ')
    for (let m; (m = rest.match(LEAD));) rest = rest.slice(m[0].length)
    const words = rest ? rest.split(' ').length : 0
    const thing = mirrored.slice(mirrored.length - words).slice(0, 6).join(' ')
    if (!words || NOTHING.test(rest)) return say(next('ink', ['Only ink. Many people say that first. Look again.', 'That is correct, and it is no help. What else?', 'Nothing? Then who is looking back?']), 'It waits.')

    const x = thing[0].toUpperCase() + thing.slice(1)
    if (seen.includes(x)) return say(next('again', [`“${x}”, again. I have moved since then. You have not.`, `“${x}”. You keep it very well.`]), null, x)
    seen.push(x)
    if (seen.length === CARDS) return say(`“${x}”. That was the tenth card. I should tell you that there is only one. It was the same ink every time.`, 'The frame hangs a little crooked now.', x)
    const sight = SIGHTS.find((s) => s.test.test(rest))
    return say((sight ? next(`sight:${SIGHTS.indexOf(sight)}`, sight.lines) : next('any', ANY)).replace('{x}', x), 'The ink runs together, and dries again.', x)
  }

  return { opening: say('You are looking at me. Most people look at the clock. Go on, then: what am I?', 'The ink is still a little wet.'), respond }
}
