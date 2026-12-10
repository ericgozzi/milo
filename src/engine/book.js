// The books speak. Most of them only talk about themselves. Five of them hold something that the cat or the clock wants,
// and have to be talked into parting with it. Their words in “quotation marks” are real; see library.js.
import { TITLE } from './library.js'
import { reflect } from './reflect.js'
import { toClauses } from './text.js'

export const WAIT_MS = 9000 // how long the water must be left alone

const UNSURE = /\b(do not know|no idea|not sure|nothing|no one|nobody|cannot remember|do not remember|forgot)\b/
const ASKS_FOR = {
  fish: /\b(fish|fishing|trout|river|cat)\b/,
  spark: /\b(spark|fire|light|lightning|warm|electric\w*|alive|cat)\b/,
  grin: /\b(grin|smile|smiling|laugh|cat)\b/,
  cake: /\b(cake|madeleine|memory|memories|remember|tea|cat)\b/,
  lever: /\b(lever|clock|time|back|past)\b/,
  praise: /\b(compliment|nice|praise|beautiful|cat)\b/,
}
const quoted = (q) => `“${q[0].toUpperCase()}${q.slice(1)}${/[.!?—]$/.test(q) ? '' : '.'}”`
const rotation = () => { const used = {}; return (id, list) => list[(used[id] = (used[id] ?? -1) + 1) % list.length] }

// `wanted` is what is needed at the moment: fish | spark | grin | cake | lever | praise, or null.
export function createBook(id, wanted = null) {
  const book = TITLE[id]
  const open = book.gives && book.gives === wanted ? QUESTS[book.gives](book) : chat(book, wanted)
  // Every answer carries a `thought`: the page the book was on, what it was listening for, and the page it is on now.
  let from = open.opening.step
  const noted = (answer) => {
    if (!answer) return null
    const thought = { from, to: answer.step, listens: from === 'done' ? 'nothing more' : LISTENS[from], known: answer.known, gives: answer.gives, quest: from === 'chat' ? null : book.gives }
    from = answer.step
    return { ...answer, thought }
  }
  return { opening: open.opening, respond: (input) => noted(open.respond(input)), ...(open.bite && { bite: () => noted(open.bite()) }) }
}

// The pages of each conversation, in order.
export const PAGES = {
  fish: ['fish', 'bait', 'wait', 'bite', 'done'],
  spark: ['stay', 'name', 'done'],
  grin: ['way', 'riddle', 'done'],
  cake: ['taste', 'who', 'done'],
  lever: ['cube', 'way', 'done'],
}
const LISTENS = {
  chat: 'a word that it knows something about',
  fish: 'the name of a fish', bait: 'something to put on the hook', wait: 'silence', bite: 'anything at all',
  stay: 'whether you run away', name: 'a name',
  way: 'which way you want to go', riddle: 'an answer to its riddle',
  taste: 'something that you have tasted', who: 'somebody who was there',
  cube: 'a yes or a no',
}

// A book that has nothing to give
function chat(book, wanted) {
  const next = rotation()
  const lines = Array.from({ length: Math.max(book.quotes.length, book.rest.length) }, (_, i) => [book.quotes[i] && quoted(book.quotes[i]), book.rest[i]]).flat().filter(Boolean)
  const say = (text, note) => ({ text, note, step: 'chat', gives: null })
  return {
    opening: say(book.hello),
    respond(input) {
      const line = toClauses(input).flat().map((w) => w.norm).join(' ')
      const about = book.about?.[wanted]
      if (about && ASKS_FOR[wanted].test(line)) return { ...say(next('about', [about, ...book.rest])), known: line.match(ASKS_FOR[wanted])[0] }
      return say(next('lines', lines))
    },
  }
}

const QUESTS = { fish: angler, spark: creature, grin: cheshire, cake: madeleine, lever: traveller }

// Frankenstein: do not run away, and give him a name.
function creature(book) {
  const next = rotation()
  let step = 'stay'
  const say = (text, note, gives = null) => ({ text, note, step, gives })
  return {
    opening: say(`${book.hello} You may run now. They all do.`, 'Two yellow eyes open behind the print.'),
    respond(input) {
      const words = toClauses(input).flat()
      const line = words.map((w) => w.norm).join(' ')
      if (step === 'stay') {
        if (/\b(run|go|bye|goodbye|leave|leaving|scared|afraid|ugly|monster|horrible|help)\b/.test(line) && !/\b(not|never|no|nor)\b/.test(line)) return say(next('run', ['“I am alone and miserable.” Yes. I thought so.', 'The door is where you left it.']), 'The eyes close a little.')
        step = 'name'
        return say('You are still here. “I ought to be thy Adam”, I said to him, and he ran. He never gave me a name. People use his, and do not notice. What would you call me?', 'The eyes come closer to the page.')
      }
      if (step === 'done') return say(next('after', ['I say it to myself when nobody is reading.', quoted(book.quotes[1])]))
      if (/\bfrankenstein\b/.test(line)) return say('That is his name. He can keep it.')
      if (/\b(monster|creature|demon|thing|it|ugly|beast|fiend)\b/.test(line)) return say('That is what the others say. I asked what you would say.')
      const name = line.replace(/^(i (would|will|shall) (call|name) you|i (call|name) you|your name is|you are|call you|you look like an?|maybe|perhaps|how about|what about|let us say|hello|hi) /, '').split(' ').slice(0, 3)
      if (!words.length || UNSURE.test(line) || /^(i|why|what|who|how|no|yes)$/.test(name[0])) return say(next('unsure', ['Nobody ever does. Try. Any name is more than I have.', 'Think of somebody who was kind to you. What were they called?']))
      step = 'done'
      const given = name.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
      return say(`“${given}”. Two hundred years, and it took you one message. There is a spark left over from that night. Take it. I do not need to be made again.`, 'Something small and warm jumps out of the page. You catch it.', 'spark')
    },
  }
}

// Alice: the riddle has no answer, and the only way through is to say so.
function cheshire(book) {
  const next = rotation()
  let step = 'way'
  const say = (text, note, gives = null) => ({ text, note, step, gives })
  return {
    opening: say(`${book.hello} Which way do you want to go?`, 'There is a cat in the tree. Most of him, at least.'),
    respond(input) {
      const line = toClauses(input).flat().map((w) => w.norm).join(' ')
      if (step === 'way') {
        step = 'riddle'
        return say('“That depends a good deal on where you want to get to.” But you have come for something. I can always tell. Very well. “Why is a raven like a writing-desk?”', 'The tail disappears. The rest of him waits.')
      }
      if (step === 'done') return say(quoted('Curiouser and curiouser!'))
      if (!/\b(do not know|not sure|no idea|no clue|give (it )?up|slightest|no answer|not know|beats me|it is not|is not)\b/.test(line)) {
        return say(next('guess', ['Wrong, but with such confidence.', 'Both have quills, somebody said. He was wrong as well. He was a professor.', 'Everybody tries so hard to be right. It is the hats, I think.', 'You could guess all night. The Hatter asked it, and he is still guessing.']), 'A little more of him disappears.')
      }
      step = 'done'
      return say('“I haven’t the slightest idea” either! There never was an answer. You are the first to admit it. Here, keep this. I was leaving anyway.', 'He vanishes slowly, beginning with the tail. The grin stays, and you pick it up.', 'grin')
    },
  }
}

// Swann's Way: a memory in exchange for a memory.
function madeleine(book) {
  const next = rotation()
  let step = 'taste'
  const say = (text, note, gives = null) => ({ text, note, step, gives })
  return {
    opening: say(`${book.hello} There is tea. Tell me, what did it taste of, when you were small?`, 'Steam rises from between the pages.'),
    respond(input) {
      const clause = toClauses(input)[0] ?? []
      const line = clause.map((w) => w.norm).join(' ')
      if (step === 'done') return say(next('after', ['Now I have remembered a staircase. Excuse me.', quoted(book.quotes[0])]))
      if (step === 'taste') {
        if (!clause.length || UNSURE.test(line) || /^(no|yes|what|why|hello|hi|how|who)\b/.test(line)) return say(next('unsure', ['It does not have to be important. Mine was a crumb.', 'Soup, perhaps. Or the paint on a toy. Take your time, I always do.']))
        step = 'who'
        const echo = reflect(clause.slice(0, 12)).map((w) => w.to).join(' ')
        return say(`“${echo[0].toUpperCase()}${echo.slice(1)}”. Do not hurry past it. Who else was in the room?`, 'He puts down his cup.')
      }
      step = 'done'
      return say(`${UNSURE.test(line) ? 'Nobody? Then you were there. That counts.' : 'Ah.'} “And suddenly the memory returns.” You see, it was never gone. It was only waiting for a taste. Take one of these with you.`, 'He gives you a madeleine, still warm.', 'cake')
    },
  }
}

// The Time Machine: see that a thing needs time to exist, and choose the right direction.
function traveller(book) {
  const next = rotation()
  let step = 'cube'
  const say = (text, note, gives = null) => ({ text, note, step, gives })
  return {
    opening: say(`${book.hello} Quickly, then. “Can an instantaneous cube exist?” One that lasts for no time at all?`, 'Behind the page, something is being wound up.'),
    respond(input) {
      const line = toClauses(input).flat().map((w) => w.norm).join(' ')
      if (step === 'cube') {
        if (!/\b(no|not|cannot|never|impossible|nope|nothing)\b/.test(line)) return say(next('cube', ['Think. It is here for no time. When would you have seen it?', 'Yes, you say? Then show it to me. Too late. You see?']))
        step = 'way'
        return say('Exactly. Everything needs a little time, or it was never there. Even a voice. So time is a road, and one can go two ways on it. I have two levers. Which way do you need to go?', 'Two small white levers shine on the page.')
      }
      if (step === 'done') return say(next('after', ['I must go. I was already gone, in fact.', quoted(book.quotes[0])]))
      if (/\b(future|forwards?|ahead|tomorrow)\b/.test(line)) return say('I have been there. At the end of it there is a red beach, with crabs. Very large ones. Think again.', 'He closes his hand over one of the levers.')
      if (!/\b(past|back|backwards?|yesterday|before|earlier|reverse|evening|ago)\b/.test(line)) return say('There are only two ways. Forwards or back?')
      step = 'done'
      return say('“This other reverses the motion.” Take it. I will not need it, I am not coming back. Give it to somebody who is good with time.', 'He puts a small white lever into your hand.', 'lever')
    },
  }
}

// The Compleat Angler: choose a fish, bait the hook, and keep quiet.
const FISH = {
  trout: { words: ['trout', 'trouts'], bait: ['worm', 'worms', 'minnow', 'minnows', 'fly', 'flies'], about: 'A trout. “The Trout is usually caught with a worm, or a minnow,” or with a fly.' },
  pike: { words: ['pike', 'luce'], bait: ['frog', 'frogs', 'minnow', 'minnows'], about: 'The pike is “taken to be the tyrant” of the fresh water. He is fond of a small green animal that jumps.' },
  carp: { words: ['carp'], bait: ['worm', 'worms', 'paste', 'bread'], about: '“The Carp is the queen of rivers.” She will take a worm, or a paste made of bread.' },
  perch: { words: ['perch'], bait: ['worm', 'worms', 'minnow', 'minnows', 'frog', 'frogs'], about: 'A perch. He is bold, and bites at a worm, a minnow or a little frog.' },
  chub: { words: ['chub', 'cheven'], bait: ['cheese', 'snail', 'snails', 'grasshopper', 'grasshoppers', 'fly', 'flies'], about: 'A chub. Offer him a grasshopper, a black snail or a piece of soft cheese.' },
  eel: { words: ['eel', 'eels'], bait: ['worm', 'worms'], about: 'Most men agree that “the Eel is a most dainty fish”. He comes for a worm, at night.' },
}
const SEA = /\b(shark|tuna|whale|cod|herring|sardines?|mackerel|octopus|crab|shrimp|lobster|anchov\w+|dolphin|swordfish|goldfish|salmon)\b/
const ANY = /\b(any|anything|whatever|you choose|do not know|do not care|no idea)\b/
const BAITS = [...new Set(Object.values(FISH).flatMap((f) => f.bait))]
function angler(book) {
  const { quotes: QUOTES } = book
  let step = 'fish' // fish | bait | wait | bite | done
  let fish = null
  let misses = 0
  let quotes = 0

  const say = (text, note) => ({ text, note, step, gives: null })
  const quote = () => quoted(QUOTES[quotes++ % QUOTES.length])
  const a = (name) => `${name === 'eel' ? 'an' : 'a'} ${name}`

  function choose(name, lead = '') {
    fish = name
    step = 'bait'
    misses = 0
    return say(`${lead}${FISH[name].about} What will you put on the hook?`)
  }

  function respond(input) {
    const words = toClauses(input).flat().map((w) => w.norm)
    const line = words.join(' ')

    if (step === 'fish') {
      const name = Object.keys(FISH).find((f) => FISH[f].words.some((w) => words.includes(w)))
      if (name) return choose(name)
      if (SEA.test(line)) return say('You will not find that one in my rivers. I know the trout, the pike, the carp, the perch, the chub and the eel. Which shall it be?')
      if (ANY.test(line) || ++misses >= 2) return choose('trout', 'Then let us begin with the one I love best. ')
      return say(`${quote()} But which fish do you seek? I know the trout, the pike, the carp, the perch, the chub and the eel.`)
    }

    if (step === 'bait') {
      const bait = words.find((w) => FISH[fish].bait.includes(w))
      if (bait) {
        step = 'wait'
        const advice = bait.startsWith('frog') ? 'A frog. “Use him as though you loved him, that is, harm him as little as you may possibly.”' : `A good choice. The ${bait} is on the hook.`
        return say(`${advice} Now the line is in the water. Be still, and send nothing until the float goes under.`, 'The float bobs on the open page.')
      }
      const other = words.find((w) => BAITS.includes(w))
      if (++misses >= 2) return say(`Let me help you. For ${a(fish)}, say “${FISH[fish].bait[0]}”.`)
      return say(`${other ? `The ${fish} does not care for that.` : quote()} Look again at what I said about the ${fish}. What will you put on the hook?`)
    }

    if (step === 'wait') return say('Hush! You have frightened it. “Study to be quiet.” I will cast again. Send nothing until the float goes under.', 'The water goes flat.')

    if (step === 'bite') {
      step = 'done'
      return { ...say(`You have it! ${a(fish)[0].toUpperCase()}${a(fish).slice(1)}, and a fine one. Take it to whoever is hungry.`, `You now have ${a(fish)}.`), gives: 'fish', kind: fish }
    }
    return say(quote())
  }

  return {
    opening: say(`${book.hello} Which fish do you seek?`, 'You can hear a river.'),
    respond,
    // Called when nobody has disturbed the water for WAIT_MS.
    bite() {
      if (step !== 'wait') return null
      step = 'bite'
      return say('The float has gone under. Pull!', 'Write anything to pull.')
    },
  }
}
