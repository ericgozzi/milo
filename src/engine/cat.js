// The cat. He steals parts of the machine and has to be talked to, or traded with, to give them back.
// Like Mi-Lo he runs on written rules, without randomness. Unlike Mi-Lo he only talks about himself.
// Every answer carries a `thought`: the rooms of his head that the message ran through, the word that woke him in the last one, and his mood afterwards.
import { toClauses } from './text.js'

const GIVES_UP = 8 // after this many fruitless messages he gets bored and drops the lamp anyway

const DEMAND = /\b(thief|steal|stole|stolen|give (it|that|him|me|us)|give back|bring (it|that) back|return|drop (it|that)|stupid|ugly|bad|hate|fat|shut up|shoo|go away|get out)\b/
const KIND = new Set('beautiful pretty handsome gorgeous cute adorable lovely soft fluffy silky shiny elegant graceful clever smart wise intelligent brilliant brave bold fast quick quiet agile strong noble royal majestic magnificent wonderful amazing great good best nice sweet charming cool perfect special impressive interesting love like admire adore'.split(' '))
const NOT = /\b(not|never|no|nobody|hardly)\b/

// What he takes, in this order, and what he wants for it.
export const QUESTS = {
  lamp: {
    wants: 'praise',
    opening: ['Mew. You can see me. Most people only see the window. Yes, I have the red lamp. It is warm, and it looks good between my paws.', 'He sits on the windowsill with the red lamp in his mouth.'],
    hints: ['Mi-Lo never says anything nice to me. He only asks questions. Mrow.', 'I have just washed all four paws. Nobody has mentioned it.', 'People used to tell me that I was beautiful. Meow. I am waiting.'],
  },
  gear: {
    wants: 'fish', says: /\b(fish|trout|pike|carp|perch|chub|eel)\b/,
    opening: ['Mrrp. You again. This wheel goes round when I hit it with my paw. I like it. I would like a fish more.', 'He sits on the windowsill with the red wheel in his mouth.'],
    hints: ['I cannot go myself. I do not do water. Wet paws, for days.', 'Some people sit next to a river all day and call it a sport. One of them wrote it down.', 'It takes patience. I believe they call it angling.'],
    thanks: 'Mmmrrow. It is looking at me. Good. That means it is fresh. Paws off, it is mine. Here is your wheel.',
  },
  tube: {
    wants: 'spark', says: /\b(spark|fire|lightning|electricity|electric|match|warm\w*)\b/,
    opening: ['Mew. I thought that this would be warm. It is blue, and my paws are cold. Bring me something that is alive. A spark would do.', 'He sits on the windowsill with a blue tube in his mouth.'],
    hints: ['At night I sit on my paws, one after the other. I only mention it.', 'There was a student who woke somebody up with lightning. Then he ran away. I would have stayed.', 'He never gave him a name. People use the name of the student, and think nothing of it.'],
    thanks: 'It moves! It is warm! Prrrrrr. That was not me. That was the window. Here, your blue thing.',
  },
  antenna: {
    wants: 'grin', says: /\b(grin|smile|smiling|laugh)\b/,
    opening: ['Meow, meow, testing. With this I can hear everything. Somebody in Peru is laughing. My face does not go that way. Find me a grin.', 'He sits on the windowsill with the antenna in his mouth.'],
    hints: ['I had an uncle who could leave his behind when he went.', 'He used to sit in a tree and confuse children. That is a good life.', 'There was a girl. She fell down something.'],
    thanks: 'How does it look? No, do not tell me. I can feel it in my whiskers. Meee-ow. Here is your ear.',
  },
  reel: {
    wants: 'cake', says: /\b(cake|madeleine|memory|memories|remember|biscuit|cookie|tea)\b/,
    opening: ['Mrow. I had this ribbon around all four paws. It is full of other people. Nobody remembers me. Bring me something that brings things back.', 'He sits on the windowsill with a tape reel in his mouth.'],
    hints: ['It always begins with a smell. Rain on a coat. Milk.', 'I have heard of a man who ate a crumb and remembered a whole town.', 'He had it with his tea, in bed. It took him seven books to finish.'],
    thanks: 'Oh. Prrr. There was a blue blanket, and I pushed it with my paws until it was right. And someone opened the window when it rained, and called me. Take your ribbon. Listen to the end of it this time.',
  },
  // The last conversation: nothing is stolen, and only his name is missing.
  name: {
    wants: null,
    opening: ['Mew. I have brought everything back. I suppose that is all, then.', 'He sits on the windowsill. There is nothing in his mouth.'],
    hints: ['I only come in when I am called. By my name, I mean. Not “puss”.', 'He called me ten minutes after the clock had struck. Every evening. He was never on time.', 'The clock saw it. The clock sees everything, and only says “tick”. Hhhh.'],
  },
}

// First match wins. Each list is used in rotation.
const TOPICS = [
  { id: 'clock', test: /\b(clock|time|hour|evening|seven|struck|strikes?|bell|when|late|minutes)\b/, lines: ['He used to call me ten minutes after the clock had struck. Every evening. He was never on time. I was. I have paws.', 'The clock and I do not speak. I hit his pendulum with my paw once. Once!'] },
  { id: 'name', test: /\b(name|called)\b/, lines: ['I had a name. Someone used to say it at this window. Mew.', 'You could guess. You would be wrong, but I would enjoy it.'] },
  { id: 'milo', test: /\b(mi-?lo|machine|computer|robot)\b/, lines: ['Mi-Lo hears every word and does not notice the paw prints on his lid.', 'I used to sleep on top of the machine. It hums, I purr. Then one day the window was shut.'] },
  { id: 'who', test: /\b(who|owner|person|family)\b/, lines: ['There was someone who built the machine. He talked to it all day. In the evening, he talked to me.', 'He wore a coat that smelled of rain. Then he did not come any more.'] },
  { id: 'why', test: /\bwhy\b/, lines: ['Because it was there, and so was my paw.', 'If I take something, somebody comes to the window. It works. Here you are.'] },
  { id: 'lonely', test: /\b(lonely|alone|sad|miss)\b/, lines: ['I am not lonely. I am outside. That is different. Mrow.', 'Nobody has opened this window for a long time. I only mention it.'] },
  { id: 'window', test: /\b(outside|window|live|home|house|where|come in|inside)\b/, lines: ['I used to live in this room. Now I live on the other side of the glass.', 'The roofs are mine, as far as the third chimney.'] },
  { id: 'book', test: /\b(books?|library|read|shelf)\b/, lines: ['I have slept on most of them. The thick ones are best.', 'One of them knows. The others only talk.'] },
  { id: 'weather', test: /\b(rain|wet|snow|wind|sun|weather|storm|cold)\b/, lines: ['Weather is something that happens to dogs.', 'It rains on me. I do not let it know that I mind.'] },
  { id: 'dog', test: /\b(dogs?|mouse|mice|birds?)\b/, lines: ['Hhhhh! We do not use that kind of language at this window.', 'Birds are just fish that went the wrong way.'] },
  { id: 'please', test: /\bplease\b/, lines: ['Please is a word for dogs.', 'That is polite. It is not enough, but it is polite.'] },
  { id: 'sorry', test: /\b(sorry|apolog\w+)\b/, lines: ['I accept. It changes nothing, but I accept.'], calm: true },
  { id: 'hello', test: /\b(hello|hi|hey|meow|miaow)\b/, lines: ['Meow. Now you. No. Your accent is terrible.', 'We have done hello already.'] },
  { id: 'thanks', test: /\b(thanks?|bye|goodbye)\b/, lines: ['I am not going anywhere. This is a good windowsill.'] },
]
const REST = ['I was not listening. I was looking at my paw.', 'Mrrrow. That sounds like a problem for Mi-Lo.', 'jjjjjjkl,,,,. Sorry. I stepped on the keys.', 'Is this about me? It should be about me. Meow.', 'One moment. I have to wash this paw. And this one.']

export function createCat(part) {
  const quest = QUESTS[part]
  const used = new Map()
  const compliments = new Set()
  let fruitless = 0
  let hints = 0
  let cross = 0
  let settled = false // he got what he wanted
  let path = []
  let word = null

  const next = (id, list) => {
    const n = used.get(id) ?? 0
    used.set(id, n + 1)
    return list[n % list.length]
  }
  const trust = () => (part === 'lamp' ? compliments.size : 1)
  const say = (text, note, more) => {
    const answer = { text, note, trust: trust(), cross, turned: false, done: false, ...more }
    return { ...answer, thought: path.length ? { path, word, trust: answer.trust, cross: answer.cross } : null }
  }
  // He looks for something in one room, and remembers that he was there.
  const enter = (room, found) => {
    path.push(room)
    word = found || null
    return word
  }
  const settle = (text, note) => {
    settled = true
    cross = 0
    return say(text, note, { done: true, trust: 2 })
  }

  function respond(input) {
    const line = toClauses(input).flat().map((w) => w.norm).join(' ')
    const letters = input.replace(/[^\p{L}]/gu, '')
    const loud = letters.length >= 4 && letters === letters.toUpperCase() && letters !== letters.toLowerCase()

    path = []
    const topic = TOPICS.find((t) => t.test.test(line))

    if (settled) {
      if (!enter('window', topic && line.match(topic.test)[0])) enter('basket')
      return say(topic ? next(topic.id, topic.lines) : next('settled', ['We are done here. The machine has a hole in it, I believe.', ...REST]), undefined, { trust: 2 })
    }
    if (part === 'name' && enter('attic', /\bjoseph\b/.test(line) && 'Joseph')) return settle('Meow! Yes! That is me. Prrrrrrrr. You took your time.', 'He stands up, stretches, and looks at the machine.')

    if (enter('ears', loud && input.trim()) || enter('temper', line.match(DEMAND)?.[0])) {
      cross++
      if (cross >= 3) {
        cross = 1
        return say('Mrrrrrr.', 'He turns his back on you.', { turned: true })
      }
      return say(next(loud ? 'loud' : 'no', loud ? ['Hhhhhhh! I have very good ears. There is no need to shout.', 'Hhhhh! Loud. Like a dog.'] : ['No. It is under my paw, and so it is mine.', 'You could ask me how I am. Nobody asks me how I am.', 'I do not give things back. I let go of them, when I feel like it.']), 'His ears go flat.')
    }

    const kind = NOT.test(line) ? [] : line.split(' ').filter((w) => KIND.has(w))
    const fresh = kind.find((w) => !compliments.has(w))
    if (part === 'lamp' && enter('mirror', fresh)) {
      compliments.add(fresh)
      const word = fresh[0].toUpperCase() + fresh.slice(1)
      cross = 0
      if (compliments.size >= 3) return settle(`“${word}”. Yes. That is the word. Take the lamp, I have finished with it. You can put it back yourself.`, 'He drops the lamp. You pick it up.')
      return say(next('kind', [`“${word}”. Prrr. Go on.`, `“${word}”. I knew that, but it is good to hear it from somebody with thumbs. Prrrrr.`]), 'He comes a little closer.')
    }

    fruitless++
    if (part === 'lamp' && fruitless >= GIVES_UP) {
      enter('basket')
      return settle('You are no good at this. Take your lamp. It tastes of dust.', 'He spits out the lamp. You pick it up.')
    }

    let text
    let note
    if (quest.says && enter('stomach', line.match(quest.says)?.[0])) [text, note] = [next('promise', ['Do not tell me about it. Put it in front of me.', 'You keep saying that word. I see nothing on this windowsill.']), 'He looks at your hands.']
    else if (part === 'lamp' && kind.length) [text, note, word] = [`You have already said “${kind[0]}”. I am more than one thing.`, 'His tail twitches.', kind[0]]
    else if (part !== 'lamp' && enter('mirror', kind[0])) text = next('praised', ['True. And?', 'You are learning. It does not change my price.'])
    else if (enter('window', topic && line.match(topic.test)[0])) text = next(topic.id, topic.lines)
    else {
      enter('basket')
      text = next('rest', REST)
    }
    if (topic?.calm) cross = 0
    // Every third message that leads nowhere makes him say a little more than he wanted to.
    if (fruitless % 3 === 0) text += ` ${quest.hints[Math.min(hints++, 2)]}`
    return say(text, note)
  }

  // Something is put in front of him.
  function take(item) {
    path = []
    enter('stomach', item === quest.wants && item)
    if (item !== quest.wants) return say('I have had that one already. It was not very good.', 'He pushes it back with one paw.')
    return settle(quest.thanks, 'He lets go of the part, and you pick it up.')
  }

  return { opening: say(...quest.opening), respond, take }
}
