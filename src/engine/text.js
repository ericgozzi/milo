// Turning raw input into clauses of words.

const CONTRACTIONS = {
  "can't": 'cannot', cant: 'cannot', "won't": 'will not', wont: 'will not', "shan't": 'shall not',
  dont: 'do not', didnt: 'did not', doesnt: 'does not', isnt: 'is not', wasnt: 'was not',
  "i'm": 'i am', im: 'i am', "i've": 'i have', ive: 'i have', "i'd": 'i would', "i'll": 'i will',
  "you're": 'you are', youre: 'you are', "you've": 'you have', "you'd": 'you would', "you'll": 'you will',
  "we're": 'we are', "they're": 'they are',
}

const expand = (w) => CONTRACTIONS[w] ?? (w.endsWith("n't") ? `${w.slice(0, -3)} not` : w)

// Returns [[{ norm, text }, …], …]. Punctuation and the word "but" end a clause.
// `norm` is used for matching, `text` is what gets quoted back.
export function toClauses(input) {
  const source = input.normalize('NFC').replace(/[‘’ʼ]/g, "'")
  const shouting = source === source.toUpperCase()
  const clauses = [[]]
  let sentenceStart = true
  for (const [piece] of source.matchAll(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*|[.,;:!?()\n—–]/gu)) {
    const lower = piece.toLowerCase()
    if (!/[\p{L}\p{N}]/u.test(piece) || lower === 'but') {
      clauses.push([])
      if (/[.!?\n]/.test(piece)) sentenceStart = true
      continue
    }
    const expanded = expand(lower)
    const keepCase = expanded === lower && !sentenceStart && !shouting
    for (const norm of expanded.split(' ')) {
      clauses.at(-1).push({ norm, text: norm === 'i' ? 'I' : keepCase ? piece : norm })
    }
    sentenceStart = false
  }
  return clauses.filter((c) => c.length)
}
