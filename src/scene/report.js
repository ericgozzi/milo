// The report, set like a typed letter on one sheet of paper. Can be saved as an image.
import { createKit, INK, WHITE } from './kit.js'
import { drawInk, dropsOf } from './blot.js'
import { blackOut } from '../engine/you.js'

export const PAGE = { w: 1240, h: 1754 }
export const STAMP = { x: 920, y: 1546 } // where the witness signs
const MONO = "'Geist Mono Variable', monospace"
const SANS = "'Geist Variable', sans-serif"
const SERIF = "'EB Garamond Variable', serif"
const MARGIN = 120

// “He said ⟦this⟧.” → words, each a list of { text, own }
function wordsOf(sentence) {
  const words = [[]]
  let own = false
  for (const char of sentence) {
    if (char === '⟦' || char === '⟧') own = char === '⟦'
    else if (char === ' ') words.push([])
    else {
      const word = words.at(-1)
      if (word.at(-1)?.own === own) word.at(-1).text += char
      else word.push({ text: char, own })
    }
  }
  return words.filter((w) => w.length)
}

// Draws the sections from `y` down, or only measures them. Returns where they end.
function body(k, sections, y, size, redact, paint) {
  const char = size * 0.6
  const lead = size * 1.5
  const max = Math.floor((PAGE.w - MARGIN * 2) / char)
  for (const [title, sentences] of sections) {
    if (paint) k.text(title, MARGIN, y + size, size * 1.05, { font: SANS, weight: 750 })
    y += lead * 1.15
    for (const sentence of sentences) {
      let at = 0
      for (const word of wordsOf(sentence)) {
        const length = word.reduce((sum, s) => sum + s.text.length, 0)
        if (at && at + length > max) { at = 0; y += lead }
        for (const { text, own } of word) {
          const x = MARGIN + at * char
          if (paint && own && redact) k.box(x, y + size * 0.12, text.length * char, size * 1.1, INK, 0, 0)
          else if (paint) k.text(text, x, y + size, size, { font: MONO, weight: own ? 650 : 450 })
          at += text.length
        }
        at++
      }
      y += lead * 1.25
    }
    y += lead * 0.55
  }
  return y
}

export function drawReport(ctx, full, { sight, redact, date, example, stamped = true }) {
  const sections = redact ? blackOut(full) : full
  const portrait = dropsOf((!redact && sight) || 'nobody') // the ink is made of letters, too
  const k = createKit(ctx)
  const { w, h } = PAGE
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  k.box(0, 0, w, h, WHITE, 0, 0)
  ctx.lineCap = 'butt'

  // Letterhead, and a portrait of the patient
  k.text('Mi-Lo', MARGIN, 190, 92, { font: SANS, weight: 800 })
  k.text('Mirror Logic. Consultations by appointment or by accident.', MARGIN, 232, 23, { font: SANS, weight: 450 })
  k.text(example ? 'Example of a report' : 'Report on one session', MARGIN, 330, 40, { font: SANS, weight: 700 })
  k.text(`Date: ${date}`, MARGIN, 376, 23, { font: MONO, weight: 450 })
  k.text(example ? 'Patient: Nora, who does not exist' : 'Patient: the person at the keyboard', MARGIN, 410, 23, { font: MONO, weight: 450 })
  k.text('Referred by: a cat', MARGIN, 444, 23, { font: MONO, weight: 450 })
  k.at(w - MARGIN - 105, 260, () => {
    k.box(-105, -140, 210, 280, WHITE, 0, 4)
    k.at(0, 0, () => drawInk(k, portrait, 0), 0, 2.7)
  })
  k.line([[MARGIN, 490], [w - MARGIN, 490]], 4)

  let size = 24
  const top = 530
  const bottom = h - 290
  while (size > 15 && body(k, sections, top, size, redact, false) > bottom) size -= 0.5
  body(k, sections, top, size, redact, true)

  // Signature, and a witness
  k.text('Mi-Lo', MARGIN, h - 172, 74, { font: SERIF, weight: 500 })
  k.line([[MARGIN, h - 152], [MARGIN + 380, h - 152]], 2)
  k.text('Signature', MARGIN, h - 124, 20, { font: SANS, weight: 450 })
  if (stamped) k.at(STAMP.x, STAMP.y, () => {
    k.ellipse(0, 16, 30, 23, INK, 0)
    for (const d of [-32, -11, 11, 32]) k.ellipse(d, -20 - (Math.abs(d) < 20 ? 10 : 0), 9.5, 12, INK, 0)
  }, 0.24)
  k.line([[w - MARGIN - 380, h - 152], [w - MARGIN, h - 152]], 2)
  k.text('Witness (asleep)', w - MARGIN - 380, h - 124, 20, { font: SANS, weight: 450 })
  k.text('This is a game. Mi-Lo is a set of rules and not a doctor, and this is not a diagnosis.', w / 2, h - 60, 20, { font: SANS, weight: 450, align: 'center' })
}
