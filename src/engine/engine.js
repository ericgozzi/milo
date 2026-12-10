import { BROKEN, CLOCK_TRIGGERS, CLUES, COMMON, CRISIS, EVENTS, KEYWORDS, LOOKUP, MEMORY, PEOPLE, PRONOUNS, REPEAT, STOCK, TELETYPE_EVERY, WEATHER_TRIGGERS } from './script.js'
import { match } from './match.js'
import { isReflectable, reflect } from './reflect.js'
import { toClauses } from './text.js'
import { describeWeather } from './weather-codes.js'

const INDEX = new Map(KEYWORDS.flatMap((k) => k.words.map((w) => [w, k])))

const PERSON = new Map(Object.entries(PEOPLE).flatMap(([as, words]) => words.map((w) => [w, as])))
const NOT_IN_A_NAME = new Set(['and', 'or', 'is', 'was', 'with', 'to', 'the', 'my'])

// “my sister” or “my older sister”: { phrase: 'your older sister', as: 'she' }, in order of appearance.
export function findPeople(clauses) {
  return clauses.flatMap((words) => words.flatMap((w, i) => {
    if (w.norm !== 'my') return []
    const end = [i + 1, i + 2].find((j) => PERSON.has(words[j]?.norm))
    if (!end || (end === i + 2 && NOT_IN_A_NAME.has(words[i + 1].norm))) return []
    // “my ex girlfriend” is one person, not two
    const last = PERSON.has(words[end + 1]?.norm) ? end + 1 : end
    return [{ phrase: ['your', ...words.slice(i + 1, last + 1).map((x) => x.text)].join(' '), as: PERSON.get(words[last].norm) }]
  }))
}

// The word or name worth looking up: { term, asked }, or null. Only this leaves the page.
const ARTICLES = new Set(['a', 'an', 'the'])
const LEADS = new Set(['a', 'an', 'the', 'about', 'of', 'in', 'at', 'to', 'into', 'with', 'for', 'some', 'play', 'played', 'playing', 'eat', 'ate', 'read', 'watched', 'studied', 'study', 'learn', 'learning'])
const ASKING = [['what', 'is'], ['what', 'are'], ['who', 'is'], ['who', 'was'], ['tell', 'me', 'about'], ['do', 'you', 'know'], ['have', 'you', 'heard', 'of'], ['look', 'up']]

function findTerm(clauses) {
  const plain = (w) => !COMMON.has(w.norm) && !INDEX.has(w.norm) && !isReflectable(w.norm) && !PERSON.has(w.norm)
  const name = (words) => words.map((w) => w.text).join(' ')

  // “What is …”, “Tell me about …”
  for (const words of clauses) {
    const lead = ASKING.find((l) => l.every((x, i) => words[i]?.norm === x))
    if (!lead) continue
    let rest = words.slice(lead.length)
    if (ARTICLES.has(rest[0]?.norm)) rest = rest.slice(1)
    const personal = rest.some((w) => isReflectable(w.norm) || w.norm in PRONOUNS || ['milo', 'mi-lo', 'it', 'that', 'this', 'we', 'us', 'our', 'if', 'what', 'how', 'why'].includes(w.norm))
    if (rest.length && rest.length <= 4 && !personal && !(rest.length === 1 && COMMON.has(rest[0].norm))) return { term: name(rest), asked: true }
  }
  // Names: capital letters inside a sentence
  for (const words of clauses) {
    const start = words.findIndex((w) => w.norm !== 'i' && w.text !== w.norm && /^\p{Lu}/u.test(w.text) && !COMMON.has(w.norm) && !INDEX.has(w.norm))
    if (start < 0) continue
    let end = start + 1
    while (words[end] && words[end].norm !== 'i' && /^\p{Lu}/u.test(words[end].text)) end++
    return { term: name(words.slice(start, end)), asked: false }
  }
  // Otherwise a likely noun: “… the violin”, “… played chess”, or a one-word message
  const flat = clauses.flat()
  const noun = flat.findLast((w, i) => w.norm.length > 3 && plain(w) && !/(ly|ing|ed)$/.test(w.norm) && (flat.length === 1 || LEADS.has(flat[i - 1]?.norm)))
  return noun ? { term: noun.text, asked: false } : null
}

function findCrisis(clauses) {
  const flat = clauses.flat().map((w) => w.norm).join(' ')
  return CRISIS.phrases.find((p) => p.re.test(flat)) ?? null
}

// Asking Mi-Lo what to do, while there is something to do
const STUCK = /\b(help|hint|hints|clue|stuck|what now|what next|(what|how|where) (should|do|can|must|could) (i|we)|cat|riddle|missing|stolen|steal|bookcase|books?|clock|lever|tape)\b/
const CLUE_EVERY = 3

export const isCrisis = (input) => Boolean(findCrisis(toClauses(input)))

// With a wheel missing, the machine runs down before the end of the sentence.
export function stall(reply) {
  const words = reply.split(' ')
  return `${words.slice(0, Math.max(2, Math.ceil(words.length * 0.6))).join(' ')} … krrk.`
}

// What the machine can tell from unfinished text. Drives the lamps while typing.
export function scan(input) {
  const clauses = toClauses(input)
  const words = clauses.flat()
  const hits = words.map((w) => INDEX.get(w.norm)).filter(Boolean)
  return {
    words: words.length,
    keywords: hits.length,
    topRank: hits.reduce((max, k) => Math.max(max, k.rank), 0),
    pronouns: words.filter((w) => isReflectable(w.norm)).length,
    memory: clauses.some((c) => match(MEMORY.pattern, c)),
    weather: hits.some((k) => k.opensTeletype || k.opensEvent),
    crisis: Boolean(findCrisis(clauses)),
  }
}

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, k) => values[k])
const pad = (n) => String(n).padStart(2, '0')

// Same inputs + same outside readings = same replies. There is no randomness anywhere.
//
// `world` is the outside reading for this turn:
//   { hour, minute, weather: null | { place, temp, code, wind, isDay, drop },
//     events: [{ id, wire, values }], lookup: null | { title, about, first, url, asked, term },
//     missing: null | 'lamp' | 'gear' | 'tube' | 'antenna' | 'reel', the part that the cat has,
//     clue: null | a key of CLUES }, what the player has to do next
export function createSession() {
  const turns = new Map() // how often each template list has been used
  const memory = []
  const said = new Set() // messages so far, to notice repetition
  let people = [] // latest first
  let topic = null
  let misses = 0
  let quiet = false
  let count = 0
  let missing = null // the part of the machine that the cat has, in this turn

  function rotate(id, list) {
    const n = turns.get(id) ?? 0
    turns.set(id, n + 1)
    return { template: list[n % list.length], index: n % list.length, total: list.length }
  }

  // Fills a template from decomposed parts and records how it was done.
  function assemble(source, parts, choice, context = {}) {
    const used = new Set([...choice.template.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1])))
    const reflected = parts.map((words, i) => ({ n: i + 1, used: used.has(i + 1), words: missing === 'tube' ? words.map((w) => ({ from: w.text, to: w.text, changed: false })) : reflect(words) }))
    const pieces = choice.template.split(/(\{\w+\})/).filter(Boolean).map((piece) => {
      const name = piece.match(/^\{(\w+)\}$/)?.[1]
      if (name in context) return { n: name, text: context[name] }
      const n = Number(name)
      return n ? { n, text: reflected[n - 1].words.map((w) => w.to).join(' ') } : { text: piece }
    })
    return { ...source, ...choice, parts: reflected, pieces, reply: pieces.map((p) => p.text).join('') }
  }

  // The outside line. Takes turns between the weather (or the clock) and the other events, unless one is asked for.
  function teletype(world, cause, id) {
    const { weather, hour, minute, events = [] } = world
    const asked = events.find((e) => e.id === id)
    const pool = asked ? [asked] : id === 'weather' ? [null] : [null, ...events]
    const n = turns.get('outside') ?? 0
    if (pool.length > 1) turns.set('outside', n + 1)
    const event = pool[n % pool.length]
    if (event) {
      const { lines, when } = EVENTS.find((e) => e.id === event.id)
      const choice = rotate(`event:${event.id}`, lines)
      return { ...choice, cause, trigger: event.id, when, wire: event.wire, reply: fill(choice.template, event.values) }
    }
    const time = `${pad(hour)}:${pad(minute)}`
    const trigger = weather ? WEATHER_TRIGGERS.find((t) => t.test(weather)) : CLOCK_TRIGGERS.find((t) => t.test(hour))
    const choice = rotate(`teletype:${trigger.id}`, trigger.lines)
    const values = weather
      ? { place: weather.place, temp: Math.round(weather.temp), wind: Math.round(weather.wind), drop: Math.round(weather.drop) }
      : { time }
    return {
      ...choice, cause, trigger: trigger.id, when: trigger.when,
      wire: weather
        ? `${values.place} / ${values.temp}°C / ${describeWeather(weather.code)} / wind ${values.wind} km/h`
        : `Local clock / ${time}`,
      reply: fill(choice.template, values),
    }
  }

  function wikipedia(found) {
    const choice = rotate(`lookup:${found.asked}`, found.asked ? LOOKUP.asked : LOOKUP.unknown)
    return {
      ...choice, cause: 'lookup', trigger: 'wikipedia', when: `“${found.term}” is on Wikipedia`,
      term: found.term, asked: found.asked, wire: `Wikipedia / ${found.title}`, url: found.url, reply: fill(choice.template, found),
    }
  }

  const emptyTrace = (input, clauses) => ({
    id: ++count, input, source: null, reply: '',
    clauses: clauses.map((words) => words.map((w) => {
      const entry = INDEX.get(w.norm)
      return { text: w.text, key: entry?.key ?? null, rank: entry?.rank ?? null, pronoun: isReflectable(w.norm), chosen: false }
    })),
    attempts: [], rule: null, outside: null, crisis: null, context: { who: people[0]?.phrase ?? null, topic },
    memory: { stored: null, recalled: null, stack: [] },
    misses: { count: 0, every: TELETYPE_EVERY },
  })
  const finishTrace = (trace, source, reply) => {
    trace.source = source
    trace.reply = reply
    trace.memory.stack = memory.map((m) => m.phrase)
    trace.misses.count = misses === 0 ? 0 : ((misses - 1) % TELETYPE_EVERY) + 1
    return trace
  }

  function contextOf(words) {
    const as = PRONOUNS[words.find((w) => w.norm in PRONOUNS)?.norm]
    const who = as && people.find((p) => p.as === as || p.as === 'any')?.phrase
    return { ...(who && { who }), ...(topic && { topic }) }
  }

  // Should something be looked up before answering? Not if a rule already has a good answer, and never after a crisis.
  function wonder(input) {
    const clauses = toClauses(input)
    if (quiet || findCrisis(clauses)) return null
    const found = findTerm(clauses)
    if (!found || found.asked) return found
    const known = clauses.some((words) => words.some((w) => {
      const entry = INDEX.get(w.norm)
      const context = contextOf(words)
      return entry?.rank > 0 && entry.rules.some((r) => (!r.needs || context[r.needs]) && match(r.pattern, words))
    }))
    return known ? null : found
  }

  // Nobody has said anything for a while: the outside line opens by itself.
  function interrupt(world) {
    if (quiet) return null
    const trace = emptyTrace(null, [])
    trace.outside = teletype(world, 'silence', world.events?.find((e) => e.id === 'sighting')?.id)
    return finishTrace(trace, 'teletype', trace.outside.reply)
  }

  // Mi-Lo reports something about itself: a part is gone, or back.
  function notice(reply, stalled = false) {
    return finishTrace({ ...emptyTrace(null, []), stalled }, 'notice', stalled ? `${reply} … krrk.` : reply)
  }

  function respond(input, world) {
    const clauses = toClauses(input)
    missing = world.missing ?? null
    if (missing === 'reel') {
      memory.length = 0
      people = []
      topic = null
    }
    const trace = emptyTrace(input, clauses)
    const finish = (source, reply) => {
      trace.stalled = missing === 'gear' && source !== 'crisis' && source !== 'clue'
      return finishTrace(trace, source, trace.stalled ? stall(reply) : reply)
    }

    const crisis = findCrisis(clauses)
    if (crisis) {
      quiet = true
      trace.crisis = crisis.label
      return finish('crisis', CRISIS.reply)
    }

    for (const p of findPeople(clauses)) people = [p, ...people.filter((x) => x.phrase !== p.phrase)]
    // 1. Collect keywords, highest rank first; ties go to the earliest word.
    const seen = new Set()
    const candidates = []
    clauses.forEach((words, c) => words.forEach((w, i) => {
      const entry = INDEX.get(w.norm)
      if (!entry || seen.has(`${entry.key}:${c}`)) return
      seen.add(`${entry.key}:${c}`)
      candidates.push({ entry, c, i })
    }))
    candidates.sort((a, b) => b.entry.rank - a.entry.rank)

    // 2. A longer message that comes back word for word gets an answer of its own.
    let answer = null
    const found = quiet ? null : world.lookup
    const useLookup = () => {
      trace.outside = wikipedia(found)
      answer = ['teletype', trace.outside.reply]
    }
    if (found?.asked) useLookup()
    const flat = clauses.flat()
    const line = flat.map((w) => w.norm).join(' ')
    if (!answer && !missing && said.has(line) && flat.length > 2 && candidates[0]?.entry.rank > 1 && !candidates[0].entry.opensTeletype) {
      trace.rule = assemble({ key: 'repeat', rank: null, pattern: REPEAT.pattern }, [flat], rotate('repeat', REPEAT.templates))
      answer = ['repeat', trace.rule.reply]
    }
    said.add(line)

    // While there is something to do, Mi-Lo helps: when asked, and by himself on every third message.
    if (world.clue) {
      const n = (turns.get('waiting') ?? 0) + 1
      const ask = STUCK.test(line)
      turns.set('waiting', ask ? 0 : n)
      if (ask || n % CLUE_EVERY === 0) {
        const id = `clue:${world.clue}`
        const told = turns.get(id) ?? 0
        turns.set(id, told + 1)
        trace.outside = null
        answer = ['clue', CLUES[world.clue][Math.min(told, CLUES[world.clue].length - 1)]]
      }
    }

    // Without antenna or tape, every other answer comes from nowhere.
    if (!answer && (missing === 'antenna' || missing === 'reel')) {
      const n = turns.get('confused') ?? 0
      turns.set('confused', n + 1)
      if (n % 2 === 0) answer = [missing === 'reel' ? 'amnesia' : 'static', rotate(`broken:${missing}`, BROKEN[missing]).template]
    }

    // Without its red lamp, Mi-Lo cannot tell which word matters and picks an ordinary one.
    if (!answer && missing === 'lamp' && flat.length) {
      const plain = (w) => !INDEX.has(w.norm) && !isReflectable(w.norm)
      const long = flat.findIndex((w) => plain(w) && w.norm.length > 3)
      const i = Math.max(0, long < 0 ? flat.findIndex(plain) : long)
      trace.clauses.flat()[i].chosen = true
      trace.rule = assemble({ key: 'broken', rank: null, pattern: null }, [[flat[i]]], rotate('broken', BROKEN.lamp))
      answer = ['broken', trace.rule.reply]
    }

    // 3. Try each keyword's patterns until one fits.
    for (const { entry, c, i } of answer ? [] : candidates) {
      const event = entry.opensEvent?.[clauses[c][i].norm]
      if (found && entry.rank === 0) {
        useLookup()
        break
      }
      if (!quiet && ((entry.opensTeletype && world.weather) || world.events?.some((e) => e.id === event))) {
        trace.outside = teletype(world, 'keyword', event ?? 'weather')
        answer = ['teletype', trace.outside.reply]
      } else {
        const context = contextOf(clauses[c])
        for (const rule of entry.rules) {
          if (rule.needs && !context[rule.needs]) continue
          const parts = match(rule.pattern, clauses[c])
          trace.attempts.push({ key: entry.key, pattern: rule.pattern, matched: Boolean(parts) })
          if (!parts) continue
          const choice = rotate(rule.turns ?? `${entry.key}:${rule.pattern}:${rule.needs ?? ''}`, rule.templates)
          trace.rule = assemble({ key: entry.key, rank: entry.rank, pattern: rule.pattern }, parts, choice, context)
          answer = ['rule', trace.rule.reply]
          break
        }
      }
      if (answer) {
        trace.clauses[c][i].chosen = true
        break
      }
    }

    if (!answer && found) useLookup()

    // 4. No rule fits: teletype on every Nth miss, then memory, then a stock phrase.
    if (!answer) {
      misses++
      if (misses % TELETYPE_EVERY === 0 && !quiet) {
        trace.outside = teletype(world, 'counter')
        answer = ['teletype', trace.outside.reply]
      } else if (memory.length) {
        const { phrase, parts } = memory.shift() // oldest first
        trace.memory.recalled = phrase
        trace.rule = assemble({ key: 'memory', rank: null, pattern: MEMORY.pattern }, parts, rotate('memory', MEMORY.templates))
        answer = ['memory', trace.rule.reply]
      } else {
        trace.rule = assemble({ key: 'stock', rank: null, pattern: null }, [], rotate('stock', STOCK))
        answer = ['stock', trace.rule.reply]
      }
    }

    // 5. Remember the first "my …" phrase for later.
    for (const words of missing === 'reel' ? [] : clauses) {
      const parts = match(MEMORY.pattern, words)
      if (!parts) continue
      const phrase = reflect(parts[2]).map((w) => w.to).join(' ')
      if (!memory.some((m) => m.phrase === phrase)) {
        memory.push({ phrase, parts })
        if (memory.length > MEMORY.limit) memory.shift()
        trace.memory.stored = phrase
      }
      break
    }
    // 6. Keep hold of the topic, so that a bare “yes”, “no” or “I don't know” has something to refer to.
    const subject = trace.rule?.pieces.findLast((p) => p.n && p.n !== 'topic')?.text
    const keyword = candidates[0]?.entry.rank > 1 && !PRONOUNS[flat[0]?.norm] ? trace.clauses.flat().find((w) => w.chosen)?.text : null
    if (trace.outside?.cause === 'lookup') topic = found.title
    else if (subject && subject.length <= 40) topic = subject
    else if (keyword) topic = keyword
    trace.context = { who: people[0]?.phrase ?? null, topic }
    return finish(...answer)
  }

  return { respond, wonder, interrupt, notice }
}
