import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession, scan } from '../src/engine/engine.js'
import { GROUPS, KEYWORDS, MEMORY } from '../src/engine/script.js'
import { reflect } from '../src/engine/reflect.js'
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
  for (const rule of [...KEYWORDS.flatMap((k) => k.rules), MEMORY]) {
    const parts = rule.pattern.split(' ')
    for (const p of parts) if (p[0] === '@') assert.ok(GROUPS[p.slice(1)], p)
    for (const t of rule.templates) {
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
