// Finds the numbers in a text, so that a sentence can be compared with its quote (FM-07).
//
// A number may be written with digits ("5,862,000", "5.862.000", "3.3", "12,8"),
// with a scale word ("5.5 million", "2 Mrd.") or as a word ("five", "zwölf").
// Separators are read both the English and the German way, and every reading
// that is valid is kept. "One"/"ein" is left out, because "a" and "one" are used
// interchangeably and would only cause false alarms.
//
// A quote is read in its own language, not in the language of the sentence: a
// German sentence with "385,8 Milliarden" can cite an English "€385.8 billion".
// If the language of a quote is not known and cannot be guessed, "billion" is
// read both ways, and a match that rests only on one of them is marked.

const WORDS = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, dozen: 12,
  zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10,
  elf: 11, zwölf: 12, zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50,
  sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90, dutzend: 12,
}

/** Scale words. "Billion" is 10^9 in English and 10^12 in German, see FM-07. */
const SCALES = {
  en: { hundred: 1e2, thousand: 1e3, million: 1e6, millions: 1e6, billion: 1e9, billions: 1e9, trillion: 1e12, trillions: 1e12 },
  de: {
    hundert: 1e2, tausend: 1e3, million: 1e6, millionen: 1e6, 'mio.': 1e6, mio: 1e6,
    milliarde: 1e9, milliarden: 1e9, 'mrd.': 1e9, mrd: 1e9, billion: 1e12, billionen: 1e12,
  },
}

const HEDGES = [
  'about', 'approximately', 'around', 'nearly', 'almost', 'roughly', 'some', 'more than', 'over', 'under',
  'less than', 'up to', 'at least', 'at most', 'etwa', 'rund', 'fast', 'knapp', 'mehr als', 'über',
  'unter', 'bis zu', 'ca.', 'circa', 'gut', 'mindestens', 'höchstens', 'beinahe',
]

const STOPWORDS = {
  en: ['the', 'of', 'and', 'to', 'in', 'is', 'was', 'for', 'that', 'with', 'by', 'which', 'were', 'are', 'from', 'on', 'this', 'its'],
  de: ['der', 'die', 'das', 'und', 'ist', 'war', 'von', 'mit', 'für', 'den', 'dem', 'des', 'ein', 'eine', 'nicht', 'auch', 'sich', 'wurde', 'im', 'zu'],
}

/** "en" or "de" by their most common words, or null if a text gives no sign. */
export function guessLang(text) {
  const words = text.toLowerCase().match(/[a-zäöüß]+/g) ?? []
  const count = (lang) => words.filter((w) => STOPWORDS[lang].includes(w)).length
  const [en, de] = [count('en'), count('de')]
  return en > de ? 'en' : de > en ? 'de' : null
}

/** Every valid reading of a token of digits and separators. */
export function readings(token) {
  const out = new Set()
  const t = token.replace(/[  ']/g, ' ')
  if (/^\d+$/.test(t)) return new Set([Number(t)])
  if (/^\d{1,3}( \d{3})+$/.test(t)) return new Set([Number(t.replace(/ /g, ''))])
  for (const [thousands, decimal] of [[',', '.'], ['.', ',']]) {
    const parts = t.split(decimal)
    if (parts.length > 2) continue
    const [whole, fraction] = parts
    const groups = whole.split(thousands)
    if (groups.length > 1 && !(/^\d{1,3}$/.test(groups[0]) && groups.slice(1).every((g) => /^\d{3}$/.test(g)))) continue
    if (!/^\d+$/.test(groups.join(''))) continue
    if (fraction !== undefined && !/^\d+$/.test(fraction)) continue
    out.add(Number(`${groups.join('')}${fraction === undefined ? '' : `.${fraction}`}`))
  }
  return out
}

/**
 * The numbers in a text, each with every value it can have and the words just
 * before it, so that a caller can see whether it is hedged ("about 120").
 */
export function numbers(text, lang = 'en') {
  // With lang null, German scale words count too, and "billion" has both values.
  const scales = { ...SCALES.en, ...(lang !== 'en' ? SCALES.de : {}) }
  if (lang === 'de') scales.billion = 1e12
  const both = lang === null ? ['billion', 'billions', 'billionen'] : []
  const found = []
  const pattern = /\d(?:[\d  ',.]*\d)?|[A-Za-zÄÖÜäöüß]+/g
  const tokens = [...text.matchAll(pattern)].map((m) => ({ raw: m[0], index: m.index }))
  for (let i = 0; i < tokens.length; i += 1) {
    const { raw, index } = tokens[i]
    const lower = raw.toLowerCase()
    let values
    if (/^\d/.test(raw)) values = readings(raw)
    else if (WORDS[lower] !== undefined) values = new Set([WORDS[lower]])
    else if (WORDS[lower.replace(/(fold|fach)$/, '')] !== undefined) values = new Set([WORDS[lower.replace(/(fold|fach)$/, '')]])
    else if (scales[lower]) {
      // A scale word after a number was taken with that number below, so this
      // one stands alone: "a thousand", "a few million", "tausend".
      found.push({ raw, index, values: new Set([scales[lower]]), before: text.slice(Math.max(0, index - 20), index) })
      continue
    } else continue
    // A following scale word multiplies, and only the multiplied value counts:
    // otherwise "5.5 million" would match "5.5 billion".
    const next = tokens[i + 1]
    const between = next ? text.slice(index + raw.length, next.index) : ''
    let end = index + raw.length
    if (next && /^[\s -]*$/.test(between)) {
      const word = next.raw.toLowerCase() + (text[next.index + next.raw.length] === '.' ? '.' : '')
      const scale = scales[word] ?? scales[next.raw.toLowerCase()]
      if (scale) {
        const factors = both.includes(next.raw.toLowerCase()) ? [1e9, 1e12] : [scale]
        const scaled = (f) => [...values].map((v) => Math.round(v * f * 1e6) / 1e6)
        const ambiguous = factors.length > 1 ? new Set(factors.flatMap(scaled)) : undefined
        values = new Set(factors.flatMap(scaled))
        end = next.index + next.raw.length
        i += 1
        found.push({ raw: text.slice(index, end), index, values, ambiguous, before: text.slice(Math.max(0, index - 20), index) })
        continue
      }
    }
    found.push({ raw: text.slice(index, end), index, values, before: text.slice(Math.max(0, index - 20), index) })
  }
  return found
}

const hedged = (before) => {
  const b = before.toLowerCase()
  return HEDGES.some((h) => new RegExp(`(^|[^\\p{L}])${h.replace('.', '\\.')}\\s*$`, 'u').test(b))
}

/**
 * Compares the numbers of a statement with those of its quotes. Returns the
 * numbers that are missing, each marked `close` if the statement hedges it and
 * a number in the quote is within 10 % (a rounding that a person should judge).
 * A quote is a string or { text, lang }. Its language is the one given, else
 * the one its words show, else unknown. A number found only through an unknown
 * "billion" comes back with `scale: true`, for a person to judge.
 */
export function missingNumbers(statement, quotes, lang = 'en') {
  const texts = quotes.map((q) => (typeof q === 'string' ? q : (q?.text ?? '')))
  const found = quotes.flatMap((q, i) => numbers(texts[i], (typeof q === 'object' && q?.lang) || guessLang(texts[i])))
  const inQuotes = found.flatMap((n) => [...n.values])
  const sure = found.flatMap((n) => [...n.values].filter((v) => !n.ambiguous))
  const out = []
  for (const n of numbers(statement, lang)) {
    // A token with no reading as one number, such as the date "5.3.2020", is compared as written.
    if (n.values.size === 0) {
      if (!texts.some((q) => q.includes(n.raw))) out.push({ raw: n.raw, close: false })
      continue
    }
    if ([...n.values].some((v) => sure.includes(v))) continue
    if ([...n.values].some((v) => inQuotes.includes(v))) {
      out.push({ raw: n.raw, close: false, scale: true })
      continue
    }
    const close = hedged(n.before) && [...n.values].some((v) => inQuotes.some((q) => q !== 0 && Math.abs(v - q) / Math.abs(q) <= 0.1))
    out.push({ raw: n.raw, close })
  }
  return out
}
