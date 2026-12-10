// Pronoun reflection: one pass over the original words, so nothing is swapped twice.

const SIMPLE = { i: 'you', me: 'you', my: 'your', mine: 'yours', myself: 'yourself', am: 'are', your: 'my', yours: 'mine', yourself: 'myself' }

const ADVERBS = new Set(['really', 'just', 'always', 'never', 'not', 'also', 'still', 'often', 'only', 'probably'])
const VERBS = new Set(['are', 'were', 'have', 'had', 'do', 'did', 'can', 'cannot', 'could', 'will', 'would', 'should', 'must', 'might', 'may', 'think', 'know', 'feel', 'want', 'need', 'like', 'love', 'hate', 'said', 'say', 'told', 'made', 'make', 'seem', 'look', 'understand', 'remember', 'hear', 'listen', 'care', 'sound', 'ask', 'asked'])
const JOINERS = new Set(['that', 'if', 'because', 'when', 'while', 'what', 'why', 'how', 'are', 'were', 'do', 'did', 'can', 'could', 'will', 'would', 'should'])

function neighbour(words, i, step) {
  let j = i + step
  while (ADVERBS.has(words[j]?.norm)) j += step
  return words[j]?.norm
}

function swap(words, i) {
  const { norm } = words[i]
  const before = neighbour(words, i, -1)
  const after = neighbour(words, i, 1)
  if (norm === 'you') return VERBS.has(after) || JOINERS.has(before) ? 'I' : 'me'
  if (norm === 'are') return before === 'you' || after === 'you' ? 'am' : null
  if (norm === 'were') return before === 'you' || after === 'you' ? 'was' : null
  if (norm === 'was') return before === 'i' || after === 'i' ? 'were' : null
  return SIMPLE[norm] ?? null
}

export const isReflectable = (norm) => norm === 'you' || Object.hasOwn(SIMPLE, norm)

export function reflect(words) {
  return words.map((w, i) => {
    const to = swap(words, i)
    return { from: w.text, to: to ?? w.text, changed: to !== null }
  })
}
