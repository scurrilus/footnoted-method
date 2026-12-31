// Checks whether a quote appears word for word in the text of a page (FM-02, FM-09).
//
// "Word for word" allows what a copy cannot keep: line breaks and runs of
// spaces, typographic quotation marks and dashes, soft hyphens, and a word
// split at the end of a line. An ellipsis ("..." or "[…]") marks an omission:
// the parts around it must appear in that order.

export function normalize(text) {
  return String(text)
    .normalize('NFC')
    .replace(/­/g, '')
    .replace(/(\p{L})-\s*\n\s*(\p{Ll})/gu, '$1$2')
    .replace(/[‘’‚‛′`´]/g, "'")
    .replace(/[“”„‟″«»]/g, '"')
    .replace(/[‐-―−]/g, '-')
    .replace(/[\s  ]+/g, ' ')
    .trim()
}

const ELLIPSIS = /\s*(?:\[\s*(?:\.\.\.|…)\s*\]|\(\s*(?:\.\.\.|…)\s*\)|\.\.\.|…)\s*/

/** Where the quote starts in the page, or -1. Omissions marked by an ellipsis are allowed. */
export function findQuote(quote, page) {
  const text = normalize(page)
  const parts = normalize(quote).split(ELLIPSIS).map((p) => p.trim()).filter(Boolean)
  if (parts.length === 0) return -1
  let from = 0
  let start = -1
  for (const part of parts) {
    const at = text.indexOf(part, from)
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

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', shy: '', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bdquo: '„', laquo: '«', raquo: '»' }

/** The readable text of an HTML page. Enough for finding quotes, not a full parser. */
export function htmlToText(html) {
  return String(html)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr|\/blockquote)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(\w+);/g, (m, name) => ENTITIES[name] ?? m)
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n+/g, '\n')
    .trim()
}
