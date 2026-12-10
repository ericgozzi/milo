// The other patient. Reads back everything that was said in the room, and to whom. No guesses, no scores:
// only your own words, counted and turned around. Used for your inside, and for the report.
//   `said` is a list of { who: milo | cat | clock | book | blot, text, book?, thought?, seen? }
import { findPeople } from './engine.js'
import { reflect } from './reflect.js'
import { COMMON, PEOPLE } from './script.js'
import { toClauses } from './text.js'

const ABOUT = new Set(['am', 'feel', 'want', 'wish', 'need', 'cannot', 'love', 'like', 'hate', 'never', 'always', 'was', 'miss', 'fear', 'dreamed', 'dreamt', 'lost'])
const ROOM = new Set(['cat', 'clock', 'lever', 'fish', 'spark', 'grin', 'milo', 'mi-lo', 'hello', 'please', 'thanks', 'thank', 'sorry', 'joseph', 'trout', 'worm', 'pull', 'wheel', 'lamp'])
const FAMILY = new Set(Object.values(PEOPLE).flat())
const unique = (list) => [...new Set(list)]

function tally(list) {
  const counts = new Map()
  for (const x of list) counts.set(x, (counts.get(x) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}

export function portrait(said) {
  const to = (who) => said.filter((s) => s.who === who)
  const milo = to('milo').map((s) => ({ ...s, clauses: toClauses(s.text) }))
  const words = milo.flatMap((s) => s.clauses.flat())
  const books = to('book')
  const answer = (quest, page) => books.find((b) => b.thought?.quest === quest && b.thought.from === page && b.thought.to !== page)?.text ?? null
  const called = books.map((b) => (b.thought?.quest === 'spark' && b.thought.from === 'name' && b.thought.to === 'done' ? b.reply.match(/^“(.+?)”/)?.[1] : null)).find(Boolean) ?? null
  return {
    messages: said.length,
    first: milo[0]?.text ?? null,
    counts: { milo: milo.length, cat: to('cat').length, clock: to('clock').length, book: books.length, blot: to('blot').length },
    books: unique(books.map((b) => b.book)),
    people: tally(milo.flatMap((s) => findPeople(s.clauses).map((p) => p.phrase))).slice(0, 5),
    words: tally(words.filter((w) => w.norm.length > 3 && !COMMON.has(w.norm) && !ROOM.has(w.norm) && !FAMILY.has(w.norm)).map((w) => w.norm)).slice(0, 9),
    // “I am …”, “I never …”, turned around
    about: unique(milo.flatMap((s) => s.clauses.flatMap((c) => {
      const at = c.findIndex((w, i) => w.norm === 'i' && ABOUT.has(c[i + 1]?.norm))
      return at < 0 || c.length - at < 3 || c.length - at > 11 ? [] : [reflect(c.slice(at)).map((w) => w.to).join(' ')]
    }))).slice(-4),
    taste: answer('cake', 'taste'),
    company: answer('cake', 'who'),
    name: called,
    praise: unique(to('cat').filter((s) => s.thought?.path.at(-1) === 'mirror' && s.thought.word).map((s) => s.thought.word)),
    sights: unique(to('blot').map((s) => s.seen).filter(Boolean)),
    loud: said.filter((s) => /\p{Lu}{4}/u.test(s.text) && s.text === s.text.toUpperCase()).length,
    questions: said.filter((s) => s.text.includes('?')).length,
  }
}

// ---- The report ---- like a letter from one doctor to another, and a little wrong.
// Returns sections of sentences. Whatever is in ⟦ ⟧ are your own words, so that they can be blacked out.
const own = (text, max = 90) => `⟦${text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text}⟧`
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const some = (n, one, many = `${one}s`) => (n === 1 ? `one ${one}` : `${n} ${many}`)

// Every passage becomes one bar of the same length, so that not even the length of a word can be seen.
export const blackOut = (sections) => sections.map(([title, lines]) => [title, lines.map((l) => l.replace(/⟦.*?⟧/g, `⟦${'x'.repeat(14)}⟧`))])

export function report(p) {
  const others = [p.counts.cat && 'a cat', p.counts.clock && 'a clock', p.books.length && some(p.books.length, 'book'), p.counts.blot && 'a picture'].filter(Boolean)
  const mother = (phrase) => phrase.replace(/^your /, 'the patient’s ')
  return [
    ['Complaint', [
      p.first ? `The session began with the words “${own(p.first)}”. I asked about it. We have not finished.` : 'The patient did not say anything to me. I found this restful.',
    ]],
    ['Observations', [
      others.length ? `The patient spoke with ${list(others)}, and says that they answered. This is correct. I heard them too.` : 'The patient spoke only with me. The others in this room are offended.',
      p.people[0] && `Somebody else was often present: ${own(mother(p.people[0][0]))}, mentioned ${times(p.people[0][1])} by the patient, and more often by me.`,
      p.about[0] && `In the patient’s own words, seen from the outside: ${list(p.about.slice(-2).map((a) => `“${own(a, 60)}”`))}.`,
      p.praise.length && `The patient told a cat that he is ${own(list(p.praise.slice(0, 4)))}. I was in the same room, and was told nothing.`,
      p.taste && `Remembers a taste: “${own(p.taste, 60)}”.${p.company ? ` Present at the time: “${own(p.company, 50)}”.` : ''}`,
      p.name && `Gave the name ${own(p.name)} to somebody who had waited for one for two hundred years. No charge.`,
      p.loud ? `Raised their voice ${times(p.loud)}. The cat has noted it.` : null,
    ].filter(Boolean)],
    ['Test', [
      p.sights.length
        ? `Method: Rorschach. The patient was shown one picture and saw ${list(p.sights.slice(0, 5).map((s) => own(s[0].toLowerCase() + s.slice(1), 40)))}. The picture agreed every time, which is not scientific.`
        : 'Method: Rorschach. The patient did not say what is in the picture. The picture is still waiting.',
    ]],
    ['Findings', [
      'The patient talks to things, and listens to the answers. Most people only do the first half.',
      p.questions > 2 ? `Asked ${p.questions} questions. I have the same habit.` : 'Asked very few questions. I had enough for both of us.',
    ]],
    ['Treatment', [
      'Open the window at ten past seven, and call somebody by their name. Repeat when it rains.',
    ]],
  ]
}
