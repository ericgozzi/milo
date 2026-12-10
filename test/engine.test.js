import test from 'node:test'
import assert from 'node:assert/strict'
import { demoVisit } from '../src/demo.js'
import { createSession, scan } from '../src/engine/engine.js'
import { createBlot } from '../src/engine/blot.js'
import { createBook, PAGES } from '../src/engine/book.js'
import { createCat, QUESTS } from '../src/engine/cat.js'
import { createClock, readTime } from '../src/engine/clock.js'
import { BOOKS } from '../src/engine/library.js'
import { CLUES, GROUPS, KEYWORDS, MEMORY, REPEAT } from '../src/engine/script.js'
import * as inside from '../src/inside/milo.js'
import { reflect } from '../src/engine/reflect.js'
import { open, pack, unpack } from '../src/engine/tape.js'
import { blackOut, portrait, report } from '../src/engine/you.js'
import { dropsOf } from '../src/scene/blot.js'
import { toClauses } from '../src/engine/text.js'

const clock = { hour: 2, minute: 14, weather: null }
const rainy = { hour: 14, minute: 0, weather: { place: 'Lugano', temp: 8.4, code: 61, wind: 12, isDay: true, drop: 0 } }
const ask = (input, world = clock) => createSession().respond(input, world)
const mirror = (s) => reflect(toClauses(s)[0]).map((w) => w.to).join(' ')

test('reflection handles context', () => {
  for (const [from, to] of [
    ['they are my friends', 'they are your friends'],
    ['you are kind to me', 'I am kind to you'],
    ['I was afraid of you', 'you were afraid of me'],
    ['why you hate me', 'why I hate you'],
    ['I am what you are', 'you are what I am'],
    ['you really are yourself', 'I really am myself'],
    ['we were late', 'we were late'],
  ]) assert.equal(mirror(from), to)
})

test('replies', () => {
  for (const [input, reply] of [
    ['My mother hates me.', 'Who else in your family hates you?'],
    ["I'm afraid of the dark", 'What is it about the dark that frightens you?'],
    ['I am afraid of you', 'What is it about me that frightens you?'],
    ['I told you', 'Perhaps in your fantasy we told each other.'],
    ['You are not listening to me', 'What makes you think I am not listening to you?'],
    ['you’re cold', 'What makes you think I am cold?'],
    ['I can’t stop', 'How do you know that you cannot stop?'],
    ['I want to leave Paris', 'Suppose you could leave Paris. What then?'],
    ['I wish I was taller', 'Why do you wish you were taller?'],
    ['I love you', 'What is it about me that you love?'],
    ['Do computers dream?', 'Do computers worry you?'],
    ['I DONT KNOW', 'Do you really not know?'],
    ['There is no hope', 'Please go on.'],
    ['No', 'Are you saying no just to be negative?'],
    ['The soup was fine, but my father never ate', 'Who else in your family never ate?'],
    ['!!!', 'Please go on.'],
  ]) assert.equal(ask(input).reply, reply, input)
})

test('falls back in order: every third miss the teletype, else memory, else stock', () => {
  const s = createSession()
  assert.equal(s.respond('I lost my red umbrella', clock).memory.stored, 'red umbrella')
  const a = s.respond('The train left', clock)
  assert.deepEqual([a.source, a.memory.recalled], ['memory', 'red umbrella'])
  assert.equal(s.respond('Trains leave', clock).source, 'stock')
  const c = s.respond('It left', clock)
  assert.equal(c.source, 'teletype')
  assert.equal(c.reply, 'It is 02:14. Why are you awake?')
  assert.deepEqual(c.misses, { count: 3, every: 3 })
})

const talk = (...lines) => {
  const s = createSession()
  return lines.map((l) => s.respond(l, clock)).at(-1)
}

test('knows who “she” is', () => {
  assert.equal(talk('My sister was there', 'She left me').reply, 'What did you do when your sister left you?')
  assert.equal(talk('My older sister was there', 'My boss too', 'She was angry').reply, 'Why do you think your boss might be angry?')
  assert.equal(talk('My sister was there', 'My father too', 'She left me').reply, 'What did you do when your sister left you?')
  assert.equal(talk('My ex girlfriend called', 'I miss her').reply, 'Have you ever said that to your ex girlfriend?')
  assert.equal(talk('She left yesterday').reply, 'Who is “she”?')
})

test('short answers refer to the topic', () => {
  assert.equal(talk('I am afraid of the dark', 'yes').reply, 'Then let us stay with “the dark”. What is the hardest part?')
  assert.equal(talk('I am afraid of the dark', "I don't know").reply, 'If you did know, what would you say about “the dark”?')
  assert.equal(talk('yes').reply, 'You seem quite sure.')
})

test('looks up only what it has no rule for, and only the word', () => {
  const wonder = (s) => createSession().wonder(s)
  assert.deepEqual(wonder('What is a Rorschach test?'), { term: 'Rorschach test', asked: true })
  assert.deepEqual(wonder('I was in New York last year'), { term: 'New York', asked: false })
  assert.deepEqual(wonder('I played chess'), { term: 'chess', asked: false })
  for (const s of ['My sister lives in Lisbon', 'What is wrong with me?', 'Who is she?', 'yes', 'I do not know', 'I want to die in Lisbon', 'It was on Monday']) assert.equal(wonder(s), null, s)
})

test('answers from a lookup', () => {
  const lookup = { title: 'Lisbon', about: 'Capital of Portugal', first: 'Lisbon is the capital of Portugal.', url: 'x', term: 'Lisbon', asked: false }
  const s = createSession()
  const r = s.respond('I was in Lisbon', { ...clock, lookup })
  assert.equal(r.reply, 'Lisbon. I had to look it up: “Capital of Portugal”. What is it to you?')
  assert.equal(r.misses.count, 0)
  assert.equal(s.respond('yes', clock).reply, 'Then let us stay with “Lisbon”. What is the hardest part?')
})

test('the outside line takes turns, answers to words, and fills silences', () => {
  const events = [{ id: 'moon', wire: 'Moon', values: { phase: 'full', lit: 100 } }, { id: 'sighting', wire: 'Window', values: { thing: 'a cat' } }]
  const s = createSession()
  const seen = Array.from({ length: 9 }, () => s.respond('The train left', { ...rainy, events })).filter((r) => r.outside).map((r) => r.outside.trigger)
  assert.deepEqual(seen, ['rain', 'moon', 'sighting'])
  assert.equal(ask('Look at the moon', { ...rainy, events }).outside.trigger, 'moon')
  const quiet = s.interrupt({ ...rainy, events })
  assert.deepEqual([quiet.input, quiet.outside.trigger, quiet.outside.cause], [null, 'sighting', 'silence'])
  s.respond('I want to die', { ...rainy, events })
  assert.equal(s.interrupt({ ...rainy, events }), null)
})

test('notices repetition', () => {
  assert.equal(talk('I am sad', 'I am sad').source, 'repeat')
  assert.notEqual(talk('I do not know', 'I do not know').source, 'repeat')
})

test('weather keyword opens the teletype only with a reading', () => {
  assert.equal(ask('It is raining', rainy).reply, 'It is raining in Lugano. Does that surprise you?')
  assert.equal(ask('It is raining').source, 'rule')
})

test('crisis wins over everything and silences the teletype', () => {
  for (const s of ['I want to die', 'my computer says kill myself', "I don't want to live", 'I wish I was dead', 'I feel suicidal', 'I want to end it all.', 'they would be better off without me']) {
    assert.equal(ask(s, rainy).source, 'crisis', s)
  }
  for (const s of ['My dog died', 'I am dying to see it', 'the phone keeps going dead', 'my dead father']) {
    assert.notEqual(ask(s).source, 'crisis', s)
  }
  const s = createSession()
  assert.equal(s.respond('my mother and I want to die', clock).memory.stored, null)
  for (let i = 0; i < 6; i++) assert.notEqual(s.respond('The train left', rainy).source, 'teletype')
})

test('is deterministic', () => {
  const run = () => {
    const s = createSession()
    return ['Hello', 'my cat is ill', 'ok', 'ok', 'ok', 'why?'].map((i) => s.respond(i, rainy).reply)
  }
  assert.deepEqual(run(), run())
})

test('script is well formed', () => {
  const words = KEYWORDS.flatMap((k) => k.words)
  assert.equal(new Set(words).size, words.length, 'a word belongs to one keyword')
  for (const rule of [...KEYWORDS.flatMap((k) => k.rules), MEMORY, REPEAT]) {
    const parts = rule.pattern.split(' ')
    for (const p of parts) if (p[0] === '@') assert.ok(GROUPS[p.slice(1)], p)
    for (const t of rule.templates) {
      for (const m of t.matchAll(/\{([a-z]+)\}/g)) assert.equal(rule.needs, m[1], t)
      for (const m of t.matchAll(/\{(\d+)\}/g)) {
        assert.ok(parts[m[1] - 1], `${rule.pattern} -> ${t}`)
        assert.notEqual(parts[m[1] - 1], '*', `possibly empty slot: ${rule.pattern} -> ${t}`)
      }
    }
  }
})

test('live scan', () => {
  const s = scan('my mother and the computer')
  assert.deepEqual([s.words, s.keywords, s.topRank, s.memory], [5, 3, 50, true])
  assert.equal(scan('').words, 0)
})

test('a missing part shows in the answers, but never in the safety reply', () => {
  const lamp = { ...clock, missing: 'lamp' }
  const t = ask('I think my mother hates the garden', lamp)
  assert.equal(t.source, 'broken')
  assert.equal(t.reply, 'You said “think”. I believe that is the important word.')
  const gear = { ...clock, missing: 'gear' }
  assert.equal(ask('My mother hates me.', gear).reply, 'Who else in your family … krrk.')
  for (const world of [lamp, gear]) assert.equal(ask('I want to die', world).reply, ask('I want to die').reply)
})

test('the cat gives the lamp back for three different compliments', () => {
  const cat = createCat('lamp')
  assert.equal(cat.respond('You are beautiful').done, false)
  assert.equal(cat.respond('You are beautiful').trust, 1)
  assert.equal(cat.respond('You are not clever').trust, 1)
  assert.equal(cat.respond('GIVE IT BACK').cross, 1)
  assert.equal(cat.respond('Such soft fur').trust, 2)
  assert.equal(cat.respond('and so clever').done, true)
})

test('the cat always gives the lamp back in the end, and turns away if pushed', () => {
  const cat = createCat('lamp')
  const answers = Array.from({ length: 8 }, () => cat.respond('The train was late'))
  assert.equal(answers.at(-1).done, true)
  const cross = createCat('gear')
  cross.respond('thief')
  cross.respond('thief')
  assert.equal(cross.respond('thief').turned, true)
})

test('the cat wants a thing, not the word for it', () => {
  for (const [part, { wants, says }] of Object.entries(QUESTS)) {
    if (!says) continue
    const cat = createCat(part)
    assert.equal(cat.respond(`I will bring you a ${wants}`).done, false)
    assert.equal(cat.take('lamp').done, false)
    assert.equal(cat.take(wants).done, true)
    assert.equal(cat.respond('hello').done, false)
    assert.ok(BOOKS.some((b) => b.gives === wants), `no book gives ${wants}`)
  }
})

test('the cat comes when he is called by his name', () => {
  const cat = createCat('name')
  assert.equal(cat.respond('Come in, Mi-Lo').done, false)
  assert.equal(cat.respond('Joseph?').done, true)
})

// Plays a conversation with a book and returns the last answer.
const read = (id, wanted, ...messages) => {
  const book = createBook(id, wanted)
  return messages.map((m) => book.respond(m)).at(-1)
}

test('the Angler teaches you to catch a fish', () => {
  const book = createBook('angler', 'fish')
  assert.equal(book.respond('A shark').step, 'fish')
  assert.equal(book.respond('The pike please').step, 'bait')
  assert.equal(book.respond('cheese').step, 'bait')
  assert.equal(book.bite(), null)
  assert.equal(book.respond('a frog').step, 'wait')
  assert.equal(book.respond('Is it there yet?').step, 'wait')
  assert.equal(book.bite().step, 'bite')
  const caught = book.respond('pull')
  assert.deepEqual([caught.gives, caught.kind], ['fish', 'pike'])
})

test('the other books give their things too', () => {
  assert.equal(read('frankenstein', 'spark', 'I am scared', 'I am not afraid', 'Frankenstein').gives, null)
  const named = read('frankenstein', 'spark', 'I will stay', 'I would call you Adam')
  assert.equal(named.gives, 'spark')
  assert.match(named.text, /^“Adam”/)
  assert.equal(read('alice', 'grin', 'That way', 'Because of the ink').gives, null)
  assert.equal(read('alice', 'grin', 'That way', 'I do not know').gives, 'grin')
  assert.equal(read('swann', 'cake', 'I forgot').step, 'taste')
  assert.equal(read('swann', 'cake', 'The soup of my grandmother', 'My brother').gives, 'cake')
})

test('a book gives nothing unless the cat wants it', () => {
  for (const { id } of BOOKS) for (const wanted of [null, 'praise', 'nonsense']) {
    const book = createBook(id, wanted)
    assert.ok(book.opening.text)
    for (let i = 0; i < 6; i++) assert.ok(!book.respond('A cat wants a fish').gives && book.respond('Hello').text)
  }
})

test('without antenna or tape, every other answer comes from nowhere', () => {
  for (const [missing, source] of [['antenna', 'static'], ['reel', 'amnesia']]) {
    const s = createSession()
    assert.equal(s.respond('My mother hates me', { ...clock, missing }).source, source)
    const second = s.respond('My father hates me', { ...clock, missing })
    assert.equal(second.source, 'rule')
    assert.equal(second.memory.stack.length, missing === 'reel' ? 0 : 2)
    assert.equal(s.respond('I want to die', { ...clock, missing }).source, 'crisis')
  }
  assert.equal(ask('My mother hates me', { ...clock, missing: 'tube' }).reply, 'Who else in your family hates me?')
})

test('the clock reads times', () => {
  for (const [said, minutes] of [['7:10', 430], ['19.10', 430], ['ten past seven', 430], ['10 past 7', 430], ['quarter to eight', 465], ['half past twelve', 30], ['seven', 420], ['at 7', 420], ['good evening', null]]) assert.equal(readTime(said), minutes, said)
})

test('the clock goes back only for somebody, with a lever, to the right time', () => {
  const clock = createClock()
  assert.equal(clock.respond('Go back for the cat').step, 'why')
  const quest = { quest: true, now: '12:00' }
  assert.equal(clock.respond('Please go back', quest).step, 'why')
  assert.equal(clock.take('lever').done, false)
  assert.equal(clock.turnTo(430), null)
  assert.equal(clock.respond('It is for the cat', quest).step, 'how')
  assert.equal(clock.take('fish').done, false)
  assert.equal(clock.take('lever').step, 'set')
  assert.match(clock.turnTo(420).text, /Nearly/)
  assert.match(clock.turnTo(450).text, /late/)
  assert.equal(clock.turnTo(60).done, false)
  assert.equal(clock.respond('ten past seven', quest).minutes, 430)
  assert.equal(clock.turnTo(430).done, true)
})

test('the Time Machine gives its lever to those who want to go back', () => {
  assert.equal(read('time', 'lever', 'Yes').step, 'cube')
  assert.equal(read('time', 'lever', 'No', 'to the future').gives, null)
  assert.equal(read('time', 'lever', 'No', 'back').gives, 'lever')
})

test('Mi-Lo helps when asked, and on every third message, but never over the safety reply', () => {
  for (const part of Object.keys(QUESTS).filter((p) => p !== 'name')) {
    const world = { ...clock, missing: part, clue: part }
    const s = createSession()
    assert.equal(s.respond('What should I do?', world).reply, CLUES[part][0])
    assert.equal(s.respond('Where is the cat?', world).reply, CLUES[part][1])
    assert.equal(s.respond('Give me a hint', world).reply, CLUES[part][2])
    assert.equal(s.respond('Help', world).reply, CLUES[part][2])
    const sources = ['My father is sad', 'I love chess', 'I had a dream'].map((m) => s.respond(m, world).source)
    assert.deepEqual(sources.map((x) => x === 'clue'), [false, false, true])
    assert.equal(s.respond('Help, I want to die', world).source, 'crisis')
  }
  assert.notEqual(ask('What should I do?').source, 'clue')
})

test('the cat remembers which rooms a message ran through, and what woke him', () => {
  const cat = createCat('lamp')
  const path = (input) => { const { thought } = cat.respond(input); return [thought.path.join(' '), thought.word] }
  assert.equal(cat.opening.thought, null)
  assert.deepEqual(path('GIVE ME THAT'), ['ears', 'GIVE ME THAT'])
  assert.deepEqual(path('give it back'), ['ears temper', 'give it'])
  assert.deepEqual(path('You are beautiful'), ['ears temper mirror', 'beautiful'])
  assert.deepEqual(path('Very beautiful'), ['ears temper mirror', 'beautiful'])
  assert.deepEqual(path('It is the rain'), ['ears temper mirror window', 'rain'])
  assert.deepEqual(path('blub'), ['ears temper mirror window basket', null])

  const hungry = createCat('gear')
  assert.deepEqual(hungry.respond('a trout').thought.path, ['ears', 'temper', 'stomach'])
  assert.deepEqual(hungry.take('cake').thought, { path: ['stomach'], word: null, trust: 1, cross: 0 })
  assert.equal(hungry.take('fish').thought.word, 'fish')
  assert.deepEqual(createCat('name').respond('Joseph').thought.path, ['attic'])
})

test('the clock remembers his questions, and does not ask more of them than he needs', () => {
  const clock = createClock()
  const answers = (a) => a.thought.tests.map(([, yes]) => yes)
  assert.deepEqual(answers(clock.respond('hello')), [false, false, true])
  assert.deepEqual(answers(clock.respond('go back')), [true])
  assert.deepEqual(answers(clock.respond('go back', { quest: true })), [false, true])
  assert.deepEqual(answers(clock.take('lever')), [true, false])
  const told = clock.respond('for the cat', { quest: true })
  assert.deepEqual([answers(told), told.thought.step], [[true], 'how'])
  assert.deepEqual(answers(clock.respond('please')), [false])
  assert.deepEqual(answers(clock.take('lever')), [true, true])
  assert.deepEqual(answers(clock.turnTo(60)), [false])
  assert.deepEqual(answers(clock.turnTo(430)), [true])
})

test('a book remembers the page it was on, and never says in advance what the answer is', () => {
  const book = createBook('alice', 'grin')
  const pages = (input) => { const { from, to } = book.respond(input).thought; return `${from} ${to}` }
  assert.equal(pages('that way'), 'way riddle')
  assert.equal(pages('feathers'), 'riddle riddle')
  assert.equal(pages('I do not know'), 'riddle done')
  for (const { id, gives } of BOOKS) {
    const open = createBook(id, gives)
    const { thought } = open.respond('hello')
    assert.ok(thought.listens, id)
    if (gives) assert.ok(PAGES[gives].includes(open.opening.step) && PAGES[gives].includes(thought.to), id)
  }
})

test('every inside can explain every kind of answer', () => {
  const log = ['I think my mother is afraid of me', 'It rains', 'blub', 'blib', 'blob', 'What is chess?', '?!', 'I think my mother is afraid of me', 'Yes']
  for (const missing of [null, 'lamp', 'gear', 'tube', 'antenna', 'reel']) {
    const session = createSession()
    const traces = [...log.map((input) => session.respond(input, { ...rainy, missing, clue: missing })), session.notice('The lamp is back.'), session.interrupt(rainy), session.respond('I want to die', rainy)]
    for (const trace of traces) {
      const steps = inside.steps({ trace, missing })
      assert.ok(steps.length && steps.every((s) => s.title && s.text), `${missing}: ${trace.input} ${trace.source} ${JSON.stringify(steps)}`)
    }
    assert.deepEqual(inside.steps({ trace: traces.at(-1), missing }).map((s) => s.id), ['off'])
  }
})

test('Mi-Lo can explain its name, and never looks it up', () => {
  for (const input of ['Why are you called Mi-Lo?', 'why are you called that', 'What does Mi-Lo mean?', 'What is Milo?', 'What is your name?', 'What does Milo stand for?', 'Who is Mi-Lo?']) {
    assert.equal(createSession().wonder(input), null, input)
    assert.match(ask(input).reply, /Mirror Logic/, input)
  }
  const session = createSession()
  const told = ['Why are you called Mi-Lo?', 'What is your name?', 'What does Mi-Lo mean?'].map((input) => session.respond(input, clock).reply)
  assert.equal(new Set(told).size, 3)
  assert.doesNotMatch(ask('Hello Mi-Lo').reply, /Mirror Logic/)
  assert.equal(ask('My mother called me').rule.key, 'family')
})

test('the picture becomes what you see, and only that', () => {
  const blot = createBlot()
  const seen = (input) => blot.respond(input).seen
  for (const [input, thing] of [['I see a bat', 'A bat'], ['Maybe it looks like two people dancing', 'Two people dancing'], ['You look like my mother', 'Your mother'], ['a house', 'A house'], ['What are you?', null], ['nothing', null], ['?!', null], ['only ink', null]]) assert.equal(seen(input), thing, input)
  assert.match(blot.respond('a bat').text, /again|keep it/)
  for (const input of ['sea', 'sun', 'moon', 'tree', 'road']) seen(input)
  assert.match(blot.respond('a shoe').text, /tenth card/)
  assert.deepEqual(dropsOf('A bat'), dropsOf('a bat'))
  assert.equal(dropsOf('a bat').length, 4)
})

test('a saved conversation comes back exactly as it was', () => {
  const tapes = [
    [open('session'), [['respond', 'My mother is afraid of me', rainy], ['notice', 'The lamp is gone.', undefined], ['interrupt', clock], ['respond', 'blub', rainy]], ['respond', 'blib', clock]],
    [open('cat', ['lamp']), [['respond', 'soft'], ['respond', 'GO'], ['respond', 'clever']], ['respond', 'beautiful']],
    [open('book', ['angler', 'fish']), [['respond', 'trout'], ['respond', 'worm'], ['bite']], ['respond', 'pull']],
    [open('clock'), [['respond', 'for the cat', { quest: true, now: '14:03' }], ['take', 'lever'], ['turnTo', 60]], ['turnTo', 430]],
    [open('blot'), [['respond', 'a bat'], ['respond', 'a fox']], ['respond', 'a bat']],
  ]
  for (const [tape, calls, next] of tapes) {
    const results = calls.map((call) => tape.call(...call))
    const copy = unpack(JSON.parse(JSON.stringify(pack(tape))))
    assert.deepEqual(copy.results.map((r) => r.reply ?? r.text), results.map((r) => r.reply ?? r.text))
    assert.deepEqual(copy.call(...next), tape.call(...next), tape.kind)
  }
})

test('the report uses your words, and marks them so that they can be blacked out', () => {
  const said = [
    { who: 'milo', text: 'My mother is afraid of me' },
    { who: 'milo', text: 'I am sad about my mother. I never call her' },
    { who: 'cat', text: 'soft', thought: { path: ['ears', 'temper', 'mirror'], word: 'soft' } },
    { who: 'book', book: 'frankenstein', text: 'Adam', reply: '“Adam”. Two hundred years.', thought: { quest: 'spark', from: 'name', to: 'done' } },
    { who: 'book', book: 'swann', text: 'onion soup', thought: { quest: 'cake', from: 'taste', to: 'who' } },
    { who: 'blot', text: 'a bat', seen: 'A bat' },
  ]
  const p = portrait(said)
  assert.deepEqual([p.people, p.name, p.taste, p.praise, p.sights], [[['your mother', 2]], 'Adam', 'onion soup', ['soft'], ['A bat']])
  assert.deepEqual(p.about, ['you are sad about your mother', 'you never call her'])
  const text = JSON.stringify(report(p))
  const black = JSON.stringify(blackOut(report(p)))
  assert.equal(new Set(black.match(/⟦.*?⟧/g)).size, 1)
  for (const word of ['mother', 'Adam', 'onion', 'soft', 'a bat', 'sad']) assert.ok(text.includes(word) && !black.includes(word), word)
  assert.ok(report(portrait([])).every(([title, lines]) => title && lines.length && lines.every(Boolean)))
})

test('the demo is a whole visit, one word before the ending', () => {
  const { game, tapes } = JSON.parse(JSON.stringify(demoVisit()))
  const sources = new Set(unpack(tapes.session).results.map((r) => r.source))
  for (const source of ['rule', 'broken', 'static', 'notice', 'teletype']) assert.ok(sources.has(source), source)
  assert.ok(!sources.has('crisis'))
  assert.ok(unpack(tapes.session).results.some((r) => r.outside?.cause === 'lookup'))
  for (const who of ['cat', 'clock', 'book', 'blot']) assert.ok(game.lines[who].some((l) => l.thought), who)
  const p = portrait(game.said)
  assert.deepEqual([p.name, p.praise.length, p.books.length], ['Emil', 3, 5])
  assert.ok(p.people.length && p.words.length && p.about.length && p.taste && p.sights.length)
  assert.equal(unpack(tapes.cat).call('respond', 'Joseph').done, true)
})
