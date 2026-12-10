import { GROUPS } from './script.js'

const cache = new Map()

function parse(pattern) {
  if (!cache.has(pattern)) {
    cache.set(pattern, pattern.split(' ').map((s) => {
      if (s === '*') return { min: 0 }
      if (s === '+') return { min: 1 }
      return { words: s[0] === '@' ? GROUPS[s.slice(1)] : [s] }
    }))
  }
  return cache.get(pattern)
}

// Matches a whole clause. Returns one array of words per pattern element, or null.
// Wildcards take as few words as they can, so the leftmost match wins.
export function match(pattern, words) {
  const elements = parse(pattern)
  const walk = (e, w) => {
    if (e === elements.length) return w === words.length ? [] : null
    const el = elements[e]
    if (el.words) {
      if (w >= words.length || !el.words.includes(words[w].norm)) return null
      const rest = walk(e + 1, w + 1)
      return rest && [[words[w]], ...rest]
    }
    for (let end = w + el.min; end <= words.length; end++) {
      const rest = walk(e + 1, end)
      if (rest) return [words.slice(w, end), ...rest]
    }
    return null
  }
  return walk(0, 0)
}
