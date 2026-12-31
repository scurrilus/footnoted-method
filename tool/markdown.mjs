// Turns the Markdown form of a result into the JSON form of schema/result.schema.json.
// The format is described in tool/README.md.

const SECTIONS = {
  sources: 'sources',
  disagreements: 'disagreements',
  'failed attempts': 'failed_attempts',
  'refuted suspicions': 'refuted_suspicions',
  checks: 'checks',
}

const ABBREVIATIONS = new Set([
  'e.g', 'i.e', 'etc', 'no', 'nos', 'vs', 'mr', 'mrs', 'ms', 'dr', 'prof', 'st', 'jr', 'sr', 'fig', 'p', 'pp', 'vol',
  'ca', 'approx', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'u.s', 'u.k',
  'z', 'u', 'd', 'v', 'o', 'z.b', 'bzw', 'nr', 'u.a', 'd.h', 'vgl', 'usw', 'sog', 'evtl', 'ggf', 'inkl', 'mio', 'mrd', 'abs', 'art', 's',
])

/** Splits a paragraph into sentences. A footnote mark and a {marker} stay with the sentence before them. */
export function splitSentences(paragraph) {
  const text = paragraph.replace(/\s+/g, ' ').trim()
  const out = []
  const boundary = /[.!?]["”’»)]*((?:\[\^[^\]]+\])*)(\s*\{[^}]*\})?(?=\s+["“„«(]?[\p{Lu}\d]|\s*$)/gu
  let start = 0
  for (const m of text.matchAll(boundary)) {
    const end = m.index + m[0].length
    const before = text.slice(start, m.index + 1)
    const word = /([\p{L}.]+)\.$/u.exec(before)?.[1]?.toLowerCase()
    // "No. 2", "e.g. the", "J. Smith": not the end of a sentence, unless a footnote follows.
    if (!m[1] && word && (ABBREVIATIONS.has(word) || /^\p{Lu}$/u.test(/([\p{L}.]+)\.$/u.exec(before)[1]))) continue
    if (!m[1] && /\d\.$/.test(before) && /^\s+\d/.test(text.slice(end))) continue
    out.push(text.slice(start, end).trim())
    start = end
  }
  if (start < text.length && text.slice(start).trim()) out.push(text.slice(start).trim())
  return out
}

/** "a | b=c | d" → first field and an object of the named ones. */
function fields(line) {
  const parts = line.split(/\s+\|\s+/).map((p) => p.trim())
  const named = {}
  const plain = []
  for (const part of parts) {
    const m = /^([a-z_-]+)=(.*)$/s.exec(part)
    if (m) named[m[1].replace(/-/g, '_')] = m[2].trim()
    else plain.push(part)
  }
  return { plain, named }
}

const unquote = (s) => s.replace(/^["“„«]([\s\S]*)["”“»]$/, '$1')

export function parse(markdown) {
  const errors = []
  let text = markdown.replace(/\r\n/g, '\n')
  const meta = {}
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text)
  if (front) {
    for (const m of front[1].matchAll(/^([a-z_]+):\s*(.*)$/gm)) meta[m[1]] = m[2].trim().replace(/^["'](.*)["']$/, '$1')
    text = text.slice(front[0].length)
  }

  const notes = new Map()
  const body = []
  const lists = { sources: [], disagreements: [], failed_attempts: [], refuted_suspicions: [], checks: [] }
  let section = null
  for (const [i, line] of text.split('\n').entries()) {
    const heading = /^##\s+(.+?)\s*$/.exec(line)
    if (heading) {
      section = SECTIONS[heading[1].toLowerCase()] ?? null
      if (!section) body.push('')
      continue
    }
    const note = /^\[\^([^\]]+)\]:\s*(.*)$/.exec(line)
    if (note) {
      const { plain, named } = fields(note[2])
      if (plain.length < 2) errors.push(`line ${i + 1}: a footnote needs "source | quote"`)
      notes.set(note[1], {
        source: plain[0],
        quote: unquote(plain.slice(1).join(' | ')),
        ...(named.loc ? { locator: named.loc } : {}),
        ...(named.translation ? { translation: unquote(named.translation) } : {}),
        ...(named.note ? { note: named.note } : {}),
      })
      continue
    }
    if (section) {
      const item = /^\s*[-*]\s+(.*)$/.exec(line)
      if (item) lists[section].push({ line: i + 1, ...fields(item[1]) })
      continue
    }
    if (/^#{1,6}\s/.test(line)) {
      body.push('')
      continue
    }
    body.push(line.replace(/^\s*(?:[-*]|\d+\.|>)\s+/, ''))
  }

  const sentences = []
  const autoIds = new Set()
  const warnings = []
  for (const paragraph of body.join('\n').split(/\n\s*\n/)) {
    for (const raw of splitSentences(paragraph)) {
      const marker = /\{([^}]*)\}\s*$/.exec(raw)
      const tokens = marker ? marker[1].trim().split(/\s+/) : []
      const marks = [...raw.matchAll(/\[\^([^\]]+)\]/g)].map((m) => m[1])
      const plain = raw.replace(/\s*\{[^}]*\}\s*$/, '').replace(/\[\^[^\]]+\]/g, '').trim()
      const fixed = tokens.find((t) => t.startsWith('#'))?.slice(1)
      const id = fixed ?? `s${sentences.length + 1}`
      const restsOn = tokens.find((t) => t.startsWith('rests-on='))?.slice(9).split(',').filter(Boolean)
      const kind = tokens.includes('conclusion') ? 'conclusion' : tokens.includes('no-claim') ? 'no-claim' : 'claim'
      const refs = []
      for (const mark of marks) {
        if (notes.has(mark)) refs.push(notes.get(mark))
        else errors.push(`${id}: footnote [^${mark}] is not defined`)
      }
      if (!fixed) autoIds.add(id)
      sentences.push({
        id,
        text: plain,
        kind,
        ...(tokens.includes('core') ? { core: true } : {}),
        ...(restsOn ? { rests_on: restsOn } : {}),
        refs,
      })
    }
  }

  const sources = lists.sources.map(({ plain, named }) => ({ id: plain[0], ...named }))
  const disagreements = lists.disagreements.map(({ plain, named }) => {
    const { note, ...values } = named
    return {
      ...(plain[0] && plain[0] !== '-' ? { sentence: plain[0] } : {}),
      values: Object.entries(values).map(([source, value]) => ({ source, value })),
      ...(note ? { note } : {}),
    }
  })
  const failed = lists.failed_attempts.map(({ named }) => named)
  const refuted = lists.refuted_suspicions.map(({ named }) => named)
  const byId = new Map(sentences.map((s) => [s.id, s]))
  const checks = lists.checks.map(({ plain, named, line }) => {
    const sentence = plain[0]
    const current = byId.get(sentence)
    if (!named.checked && !current && named.action !== 'removed') errors.push(`line ${line}: check of unknown sentence ${sentence}`)
    // Numbered ids move when a sentence is added, and the check would then apply to another sentence.
    if (!named.checked && autoIds.has(sentence)) {
      warnings.push({ rule: 'FM-15', where: sentence, message: `line ${line}: a check of a numbered sentence without checked=; give the sentence a fixed id {#${sentence}} or record the checked wording` })
    }
    return {
      sentence,
      round: Number(named.round ?? 1),
      checker: named.checker ?? '',
      separate: /^(yes|true|ja)$/i.test(named.separate ?? ''),
      verdict: named.verdict,
      ...(named.action ? { action: named.action } : {}),
      ...(named.reason ? { reason: named.reason } : {}),
      // Without "checked=", a check written by hand applies to the sentence as it stands.
      checked_text: named.checked ? unquote(named.checked) : (current?.text ?? ''),
    }
  })

  const result = {
    fm: meta.fm ?? '1.0',
    title: meta.title ?? '',
    lang: meta.lang ?? 'en',
    ...(meta.access_setting ? { access_setting: meta.access_setting } : {}),
    ...(meta.level ? { level: meta.level } : {}),
    sentences,
    sources,
    disagreements,
    failed_attempts: failed,
    refuted_suspicions: refuted,
    checks,
  }
  return { result, errors, warnings }
}
