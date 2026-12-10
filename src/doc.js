// Shared state: the conversation, what the machine is doing, and which trace is open.
import { computed, reactive } from 'vue'
import { createSession, scan } from './engine/engine.js'
import { refreshReading, station } from './weather.js'

const STAGE_MS = 450
const CHAR_MS = 22

let session = createSession()
let typingTimer
let skip = false
let run = 0

export const doc = reactive({
  tab: 'machine',
  draft: '',
  turns: [], // engine traces, in order
  printing: null, // { id, text } while a reply is being typed out
  stage: null, // input | scan | reflect | memory | outside | output
  busy: false,
  typing: false,
  keyCode: 0,
  quiet: false, // set once the safety rule has fired
  openTrace: null, // turn id shown in the matrix; null = latest
})

export const live = computed(() => scan(doc.draft))
export const latest = computed(() => doc.turns.at(-1) ?? null)

export function noteKey(key) {
  if (key.length === 1) doc.keyCode = key.charCodeAt(0) & 0xff
  doc.typing = true
  clearTimeout(typingTimer)
  typingTimer = setTimeout(() => { doc.typing = false }, 500)
}

function world() {
  const now = new Date()
  return { hour: now.getHours(), minute: now.getMinutes(), weather: station.reading && { ...station.reading } }
}

// The machine shows only the steps this reply really went through.
function stagesOf(trace) {
  const reflected = trace.rule?.parts.some((p) => p.used && p.words.some((w) => w.changed))
  return [
    'input',
    'scan',
    reflected && 'reflect',
    (trace.memory.stored || trace.memory.recalled) && 'memory',
    trace.outside && 'outside',
    'output',
  ].filter(Boolean)
}

const wait = async (ms) => {
  const end = performance.now() + ms
  while (!skip && performance.now() < end) await new Promise((r) => setTimeout(r, Math.min(ms, 30)))
}

export async function submit() {
  if (doc.busy) { skip = true; return } // a second Enter finishes the current reply at once
  const input = doc.draft.trim()
  if (!input) return
  const mine = ++run
  skip = matchMedia('(prefers-reduced-motion: reduce)').matches
  doc.busy = true
  doc.typing = false
  doc.draft = ''
  doc.keyCode = 0

  doc.stage = 'input'
  await refreshReading()
  if (mine !== run) return
  const trace = session.respond(input, world())
  doc.openTrace = null
  doc.printing = { id: trace.id, text: '' }
  doc.turns.push(trace)

  if (trace.source === 'crisis') {
    doc.quiet = true // no show: the message appears immediately
  } else {
    for (const stage of stagesOf(trace)) {
      doc.stage = stage
      if (stage !== 'output') await wait(STAGE_MS)
      if (mine !== run) return
    }
    for (let i = 1; i <= trace.reply.length && !skip; i++) {
      doc.printing.text = trace.reply.slice(0, i)
      await wait(CHAR_MS)
      if (mine !== run) return
    }
  }
  doc.printing = null
  doc.stage = null
  doc.busy = false
}

export function restart() {
  run++
  session = createSession()
  Object.assign(doc, { draft: '', turns: [], printing: null, stage: null, busy: false, quiet: false, openTrace: null, keyCode: 0 })
}

export function showTrace(id) {
  doc.openTrace = id
  doc.tab = 'matrix'
  window.scrollTo(0, 0)
}
