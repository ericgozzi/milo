import { CLOCK_TRIGGERS, CRISIS, KEYWORDS, MEMORY, STOCK, TELETYPE_EVERY, WEATHER_TRIGGERS } from './script.js'
import { match } from './match.js'
import { isReflectable, reflect } from './reflect.js'
import { toClauses } from './text.js'
import { describeWeather } from './weather-codes.js'

const LOOKUP = new Map(KEYWORDS.flatMap((k) => k.words.map((w) => [w, k])))

function findCrisis(clauses) {
  const flat = clauses.flat().map((w) => w.norm).join(' ')
  return CRISIS.phrases.find((p) => p.re.test(flat)) ?? null
}

// What the machine can tell from unfinished text. Drives the lamps while typing.
export function scan(input) {
  const clauses = toClauses(input)
  const words = clauses.flat()
  const hits = words.map((w) => LOOKUP.get(w.norm)).filter(Boolean)
  return {
    words: words.length,
    keywords: hits.length,
    topRank: hits.reduce((max, k) => Math.max(max, k.rank), 0),
    pronouns: words.filter((w) => isReflectable(w.norm)).length,
    memory: clauses.some((c) => match(MEMORY.pattern, c)),
    weather: hits.some((k) => k.opensTeletype),
    crisis: Boolean(findCrisis(clauses)),
  }
}

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, k) => values[k])
const pad = (n) => String(n).padStart(2, '0')

// Same inputs + same outside readings = same replies. There is no randomness anywhere.
//
// `world` is the outside reading for this turn:
//   { hour, minute, weather: null | { place, temp, code, wind, isDay, drop } }
export function createSession() {
  const turns = new Map() // how often each template list has been used
  const memory = []
  let misses = 0
  let quiet = false
  let count = 0

  function rotate(id, list) {
    const n = turns.get(id) ?? 0
    turns.set(id, n + 1)
    return { template: list[n % list.length], index: n % list.length, total: list.length }
  }

  // Fills a template from decomposed parts and records how it was done.
  function assemble(source, parts, choice) {
    const used = new Set([...choice.template.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1])))
    const reflected = parts.map((words, i) => ({ n: i + 1, used: used.has(i + 1), words: reflect(words) }))
    const pieces = choice.template.split(/(\{\d+\})/).filter(Boolean).map((piece) => {
      const n = Number(piece.match(/^\{(\d+)\}$/)?.[1])
      return n ? { n, text: reflected[n - 1].words.map((w) => w.to).join(' ') } : { text: piece }
    })
    return { ...source, ...choice, parts: reflected, pieces, reply: pieces.map((p) => p.text).join('') }
  }

  function teletype(world, cause) {
    const { weather, hour, minute } = world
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

  function respond(input, world) {
    const clauses = toClauses(input)
    const trace = {
      id: ++count, input, source: null, reply: '',
      clauses: clauses.map((words) => words.map((w) => {
        const entry = LOOKUP.get(w.norm)
        return { text: w.text, key: entry?.key ?? null, rank: entry?.rank ?? null, pronoun: isReflectable(w.norm), chosen: false }
      })),
      attempts: [], rule: null, outside: null, crisis: null,
      memory: { stored: null, recalled: null, stack: [] },
      misses: { count: 0, every: TELETYPE_EVERY },
    }
    const finish = (source, reply) => {
      trace.source = source
      trace.reply = reply
      trace.memory.stack = memory.map((m) => m.phrase)
      trace.misses.count = misses === 0 ? 0 : ((misses - 1) % TELETYPE_EVERY) + 1
      return trace
    }

    const crisis = findCrisis(clauses)
    if (crisis) {
      quiet = true
      trace.crisis = crisis.label
      return finish('crisis', CRISIS.reply)
    }

    // 1. Collect keywords, highest rank first; ties go to the earliest word.
    const seen = new Set()
    const candidates = []
    clauses.forEach((words, c) => words.forEach((w, i) => {
      const entry = LOOKUP.get(w.norm)
      if (!entry || seen.has(`${entry.key}:${c}`)) return
      seen.add(`${entry.key}:${c}`)
      candidates.push({ entry, c, i })
    }))
    candidates.sort((a, b) => b.entry.rank - a.entry.rank)

    // 2. Try each keyword's patterns until one fits.
    let answer = null
    for (const { entry, c, i } of candidates) {
      if (entry.opensTeletype && world.weather && !quiet) {
        trace.outside = teletype(world, 'keyword')
        answer = ['teletype', trace.outside.reply]
      } else {
        for (const rule of entry.rules) {
          const parts = match(rule.pattern, clauses[c])
          trace.attempts.push({ key: entry.key, pattern: rule.pattern, matched: Boolean(parts) })
          if (!parts) continue
          const choice = rotate(`${entry.key}:${rule.pattern}`, rule.templates)
          trace.rule = assemble({ key: entry.key, rank: entry.rank, pattern: rule.pattern }, parts, choice)
          answer = ['rule', trace.rule.reply]
          break
        }
      }
      if (answer) {
        trace.clauses[c][i].chosen = true
        break
      }
    }

    // 3. No rule fits: teletype on every Nth miss, then memory, then a stock phrase.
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

    // 4. Remember the first "my …" phrase for later.
    for (const words of clauses) {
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
    return finish(...answer)
  }

  return { respond }
}
