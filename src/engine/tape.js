// Every conversation here follows from what was said, without any chance. So instead of its state, only its calls are
// written down, and playing them again brings back the same conversation.
import { createBlot } from './blot.js'
import { createBook } from './book.js'
import { createCat } from './cat.js'
import { createClock } from './clock.js'
import { createSession } from './engine.js'

const MAKE = { session: createSession, cat: createCat, book: createBook, clock: createClock, blot: createBlot }

// A conversation with a tape running: { opening, call(method, …), calls, results }
export function open(kind, args = [], calls = []) {
  const engine = MAKE[kind](...args)
  const tape = {
    kind, args, calls: [],
    opening: engine.opening,
    wonder: engine.wonder, // asks, but changes nothing
    can: (method) => Boolean(engine[method]),
    call(method, ...given) {
      const result = engine[method](...given)
      // A call without a result has changed nothing.
      if (result) tape.calls.push([method, given])
      return result
    },
  }
  tape.results = calls.map(([method, given]) => tape.call(method, ...given))
  return tape
}

export const pack = (tape) => tape && { kind: tape.kind, args: tape.args, calls: tape.calls }
export const unpack = (p) => p && open(p.kind, p.args, p.calls)
