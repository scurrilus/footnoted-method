// Checks whether a quote appears word for word in the text of a page (FM-02, FM-09).
//
// "Word for word" allows what a copy cannot keep: line breaks and runs of
// spaces, typographic quotation marks and dashes, soft hyphens, and a word
// split at the end of a line. An ellipsis ("..." or "[…]") marks an omission:
// the parts around it must appear in that order.

export function normalize(text, { hyphen = 'join' } = {}) {
  return String(text)
    .normalize('NFC')
    .replace(/­/g, '')
    // A hyphen at the end of a line splits a word ("re-\nport") or belongs to it
    // ("well-\nknown"). findQuote tries both readings.
    .replace(/(\p{L})-\s*\n\s*(\p{Ll})/gu, hyphen === 'join' ? '$1$2' : '$1-$2')
    .replace(/[‘’‚‛′`´]/g, "'")
    .replace(/[“”„‟″«»]/g, '"')
    .replace(/[‐-―−]/g, '-')
    .replace(/[\s  ]+/g, ' ')
    .trim()
}

const ELLIPSIS = /\s*(?:\[\s*(?:\.\.\.|…)\s*\]|\(\s*(?:\.\.\.|…)\s*\)|\.\.\.|…)\s*/

/** Where the quote starts in the page, or -1. Omissions marked by an ellipsis are allowed. */
export function findQuote(quote, page) {
  const joined = locate(quote, normalize(page))
  return joined >= 0 ? joined : locate(quote, normalize(page, { hyphen: 'keep' }))
}

function locate(quote, text) {
  // A quote may end a sentence early with its own full stop, and may start a
  // sentence with a capital that is lower case in the middle of the page.
  const cleaned = normalize(quote).replace(/^["']+|["']+$/g, '').replace(/[.,;:!?]+$/, '')
  const parts = cleaned.split(ELLIPSIS).map((p) => p.trim()).filter(Boolean)
  if (parts.length === 0) return -1
  let from = 0
  let start = -1
  for (const [i, part] of parts.entries()) {
    let at = text.indexOf(part, from)
    if (at < 0 && i === 0) {
      const flipped = part[0] === part[0].toUpperCase() ? part[0].toLowerCase() + part.slice(1) : part[0].toUpperCase() + part.slice(1)
      at = text.indexOf(flipped, from)
    }
    if (at < 0) return -1
    if (start < 0) start = at
    from = at + part.length
  }
  return start
}

/** The text before the quote in the page, as context for a checker (FM-15). */
export function contextBefore(quote, page, length = 400) {
  const text = normalize(page)
  const at = findQuote(quote, page)
  if (at <= 0) return ''
  const before = text.slice(Math.max(0, at - length), at)
  if (at <= length) return before.trim()
  // Start at a sentence or word boundary.
  const cut = before.search(/(?<=[.!?]\s)\S/)
  return (cut > 0 && cut < before.length - 40 ? before.slice(cut) : before.replace(/^\S*\s/, '')).trim()
}

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', shy: '',
  lsquo: '‘', rsquo: '’', sbquo: '‚', ldquo: '“', rdquo: '”', bdquo: '„', laquo: '«', raquo: '»', lsaquo: '‹', rsaquo: '›',
  auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', euml: 'ë', iuml: 'ï',
  eacute: 'é', egrave: 'è', ecirc: 'ê', aacute: 'á', agrave: 'à', acirc: 'â', iacute: 'í', oacute: 'ó', ograve: 'ò',
  ocirc: 'ô', uacute: 'ú', ugrave: 'ù', ucirc: 'û', ccedil: 'ç', ntilde: 'ñ', Eacute: 'É', Ccedil: 'Ç', oslash: 'ø',
  aring: 'å', aelig: 'æ', euro: '€', pound: '£', cent: '¢', yen: '¥', copy: '©', reg: '®', deg: '°', plusmn: '±',
  times: '×', divide: '÷', frac12: '½', frac14: '¼', frac34: '¾', sup2: '²', sup3: '³', micro: 'µ', middot: '·',
  sect: '§', para: '¶', minus: '−', thinsp: ' ', ensp: ' ', emsp: ' ', zwnj: '', zwj: '', lrm: '', rlm: '',
}
const INLINE = 'a|abbr|b|bdi|bdo|cite|code|data|dfn|em|i|kbd|mark|q|s|samp|small|span|strong|sub|sup|time|u|var|wbr|font'

/** A character from a numeric entity, or the entity itself if the number is no character. */
const codePoint = (m, n) => {
  try {
    return String.fromCodePoint(n)
  } catch {
    return m
  }
}

// The inside of a tag: an attribute value in quotes may contain ">", as the
// JSON in Wikipedia's data-mw does ("<ref name=...>"). It must not end the tag.
const ATTRS = `(?:[^>"']|"[^"]*"|'[^']*')*`

/** The readable text of an HTML page. Enough for finding quotes, not a full parser. */
export function htmlToText(html) {
  return String(html)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(new RegExp(`<(?:br|/p|/div|/li|/h\\d|/tr|/blockquote)\\b${ATTRS}>`, 'gi'), '\n')
    // Inline tags sit inside words ("H<sub>2</sub>O"), other tags between them.
    .replace(new RegExp(`</?(?:${INLINE})\\b${ATTRS}>`, 'gi'), '')
    // Only a "<" that starts a tag name; a stray "<" in text is left alone.
    .replace(new RegExp(`</?[A-Za-z!]${ATTRS}>`, 'g'), ' ')
    .replace(/&#(\d+);/g, (m, n) => codePoint(m, Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => codePoint(m, parseInt(n, 16)))
    .replace(/&(\w+);/g, (m, name) => ENTITIES[name] ?? m)
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n+/g, '\n')
    .trim()
}
