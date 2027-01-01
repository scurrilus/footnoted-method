// The machine checks of the rules, as their "Check" sections describe them.
//
// Every finding has a status:
// - violation: a script can see that the rule is broken
// - warning:   probably broken, a person should look (FM-07 asks for warnings)
// - judgement: a script cannot decide, a person or a model has to read
// A rule without a finding passed the machine part of its check. That never
// means that a statement is true.
import { missingNumbers, numbers } from './numbers.mjs'
import { findQuote } from './quote.mjs'
import { validate } from './schema.mjs'

export const RULES = ['FM-01', 'FM-02', 'FM-03', 'FM-04', 'FM-05', 'FM-06', 'FM-07', 'FM-08', 'FM-09', 'FM-10', 'FM-11', 'FM-12', 'FM-13', 'FM-14', 'FM-15']
export const JUDGEMENT_ONLY = {
  'FM-03': 'does each quote support its sentence fully? Run `footnoted review` for a second check, see FM-15',
  'FM-04': 'subject, attribution, calculation and ambiguity of each claim need reading',
  'FM-11': 'gathering and judging happen before the text exists; a script cannot see them',
  'FM-12': 'results that were not published do not show up in a text',
}
const ACCESS_SETTINGS = ['open', 'lawful', 'own-responsibility']
const READER_ACCESS = ['open', 'registration', 'payment', 'library', 'archive', 'unreachable']
const LEVELS = ['supported', 'partly supported', 'no result']
const VERDICTS = ['fully', 'partly', 'not']
const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Hosts that serve documents of many publishers. Sharing one of them says nothing about origin. */
const SHARED_HOSTS = ['doi.org', 'dx.doi.org', 'web.archive.org', 'archive.org', 'archive.ph', 'archive.today', 'books.google.com', 'scholar.archive.org']

const host = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

/**
 * Groups sources that do not count as independent of each other (FM-06): same
 * host, publisher, agency or press release, or one taken from the other.
 */
export function independentGroups(sources) {
  const parent = new Map(sources.map((s) => [s.id, s.id]))
  const find = (id) => (parent.get(id) === id ? id : find(parent.get(id)))
  const join = (a, b) => parent.has(a) && parent.has(b) && parent.set(find(a), find(b))
  const keys = (s) => [
    host(s.url) && !SHARED_HOSTS.includes(host(s.url)) && `host:${host(s.url)}`,
    s.publisher && `publisher:${s.publisher.toLowerCase()}`,
    s.agency && `agency:${s.agency.toLowerCase()}`,
    s.press_release && `release:${s.press_release.toLowerCase()}`,
  ].filter(Boolean)
  const seen = new Map()
  for (const s of sources) {
    for (const k of keys(s)) {
      if (seen.has(k)) join(s.id, seen.get(k))
      else seen.set(k, s.id)
    }
    for (const other of [s.taken_from, s.reprint_of]) if (other) join(s.id, other)
  }
  const groups = new Map()
  for (const s of sources) groups.set(find(s.id), [...(groups.get(find(s.id)) ?? []), s.id])
  return [...groups.values()]
}

/**
 * Fields that the checks below already report, missing or wrong, with their
 * rule. The schema would only say the same again.
 */
const REPORTED = /^\$\.(level|access_setting|sources\[\d+\]\.(id|title|publisher|accessed|reader_access)|checks\[\d+\]\.verdict)$/

/**
 * Checks a result. `pages` maps a source id to the text of its page, where one
 * is available. With `schema`, the result is also compared with the format.
 */
export function check(result, { pages = new Map(), notes = [], schema = null } = {}) {
  const findings = []
  const add = (rule, status, where, message) => findings.push({ rule, status, where, message })
  const sentences = result.sentences ?? []
  const sources = result.sources ?? []
  const sourceById = new Map(sources.map((s) => [s.id, s]))
  const lang = result.lang ?? 'en'
  const withClaim = sentences.filter((s) => s.kind !== 'no-claim')
  for (const n of notes) add(n.rule, n.status ?? 'warning', n.where, n.message)

  // Format: what every other check relies on. A field the format does not know is
  // only a warning, because it changes nothing the checks read.
  if (schema) {
    for (const e of validate(schema, result)) {
      if (e.problem !== 'unknown' && REPORTED.test(e.path)) continue
      add('format', e.problem === 'unknown' ? 'warning' : 'violation', e.path, e.message)
    }
  }
  const seenIds = new Set()
  for (const s of sentences) {
    if (seenIds.has(s.id)) add('format', 'violation', s.id, 'sentence id is used twice')
    seenIds.add(s.id)
  }
  const seenSources = new Set()
  for (const s of sources) {
    if (!s.id) add('format', 'violation', '-', 'a source has no id')
    else if (seenSources.has(s.id)) add('format', 'violation', s.id, 'source id is used twice')
    seenSources.add(s.id)
    if (!s.title) add('format', 'violation', s.id, 'source has no title')
    if (!s.publisher) add('format', 'violation', s.id, 'source has no publisher')
  }
  for (const s of sentences) {
    for (const r of s.refs ?? []) {
      if (!sourceById.has(r.source)) add('format', 'violation', s.id, `cites source "${r.source}", which is not listed`)
    }
  }

  // FM-01: every sentence that claims something carries its own reference.
  for (const s of withClaim) {
    if (s.kind === 'claim' && (s.refs ?? []).length === 0) add('FM-01', 'violation', s.id, 'claims something but has no reference')
    if (s.kind === 'conclusion') {
      if (!s.rests_on?.length) add('FM-01', 'violation', s.id, 'a conclusion has to name the sentences it rests on')
      for (const id of s.rests_on ?? []) if (!seenIds.has(id)) add('FM-01', 'violation', s.id, `rests on ${id}, which does not exist`)
    }
  }

  // FM-02 and FM-09: a quote for every reference, found word for word in the opened page.
  for (const s of sentences) {
    for (const r of s.refs ?? []) {
      if (!r.quote?.trim()) {
        add('FM-02', 'violation', s.id, `the reference to ${r.source} has no quote`)
        continue
      }
      if (!pages.has(r.source)) continue
      if (findQuote(r.quote, pages.get(r.source)) < 0) {
        add('FM-02', 'violation', s.id, `the quote does not appear word for word in ${r.source}`)
        add('FM-10', 'judgement', s.id, `the quote is missing from ${r.source}; it may come from a reprint`)
      }
    }
  }
  const unchecked = sources.filter((s) => !pages.has(s.id) && s.reader_access !== 'unreachable').map((s) => s.id)
  if (unchecked.length > 0) {
    add('FM-02', 'judgement', unchecked.join(', '), 'no page text available, quotes were not compared (add `snapshot=` or use --fetch)')
  }

  // FM-05: the core statement has references to two independent sources; the level matches.
  const core = sentences.filter((s) => s.core)
  if (core.length === 0) add('FM-05', 'violation', '-', 'no sentence is marked as the core statement')
  const reachable = sources.filter((s) => s.reader_access !== 'unreachable')
  const groups = independentGroups(reachable)
  const cited = new Set(sentences.flatMap((s) => (s.refs ?? []).map((r) => r.source)))
  const independent = groups.filter((g) => g.some((id) => cited.has(id))).length
  for (const s of core) {
    const ids = [...new Set((s.refs ?? []).map((r) => r.source))].filter((id) => sourceById.get(id)?.reader_access !== 'unreachable')
    if (ids.length < 2) add('FM-05', 'violation', s.id, 'the core statement needs references to two different reachable sources')
    else {
      const coreGroups = groups.filter((g) => g.some((id) => ids.includes(id))).length
      if (coreGroups < 2) add('FM-06', 'violation', s.id, `the sources of the core statement (${ids.join(', ')}) share a host, publisher, agency or press release`)
      add('FM-05', 'judgement', s.id, 'does each source support the core statement alone?')
    }
  }
  const expected = independent >= 3 ? 'supported' : independent === 2 ? 'partly supported' : 'no result'
  if (!result.level) add('FM-05', 'violation', '-', `the level is not stated; by the count of independent sources it is "${expected}"`)
  else if (!LEVELS.includes(result.level)) add('FM-05', 'violation', '-', `unknown level "${result.level}"`)
  else if (result.level !== expected) {
    // A script can only count recorded differences, so it can overcount. Claiming less is always allowed.
    const rank = (l) => LEVELS.length - LEVELS.indexOf(l)
    if (rank(result.level) > rank(expected)) add('FM-05', 'violation', '-', `level "${result.level}" claims more than ${independent} independent source(s) allow`)
  }

  // FM-06: identical quotes from different sources are a warning sign.
  const quoteOwners = new Map()
  for (const s of sentences) {
    for (const r of s.refs ?? []) {
      if (!r.quote) continue
      const key = r.quote.trim().toLowerCase()
      const owners = quoteOwners.get(key) ?? new Set()
      owners.add(r.source)
      quoteOwners.set(key, owners)
    }
  }
  for (const owners of quoteOwners.values()) {
    if (owners.size > 1) add('FM-06', 'warning', [...owners].join(', '), 'identical quotes in different sources; they may share an origin')
  }

  // FM-07: every number in a sentence also appears in its quote, or a note explains it.
  for (const s of sentences) {
    const refs = s.refs ?? []
    if (refs.length === 0) continue
    // Each quote is read in the language of its source, if one is given (FM-07: "billion").
    const missing = missingNumbers(s.text, refs.map((r) => ({ text: r.quote ?? '', lang: sourceById.get(r.source)?.lang })), lang)
    if (missing.length === 0) continue
    const explained = refs.some((r) => r.note)
    for (const m of missing) {
      if (m.scale) add('FM-07', 'judgement', s.id, `"${m.raw}" matches the quote only if its "billion" means a thousand million; state the language of the source (lang=)`)
      else if (explained) add('FM-07', 'judgement', s.id, `"${m.raw}" is not in the quote; is the note correct?`)
      else if (m.close) add('FM-07', 'judgement', s.id, `"${m.raw}" is close to a number in the quote; is the rounding allowed?`)
      else add('FM-07', 'warning', s.id, `"${m.raw}" is not in the quote and no note explains it`)
    }
  }

  // FM-08: a recorded disagreement names two values from two different sources.
  for (const [i, d] of (result.disagreements ?? []).entries()) {
    const where = d.sentence ?? `disagreement ${i + 1}`
    const values = d.values ?? []
    if (values.length < 2 || new Set(values.map((v) => v.source)).size < 2) {
      add('FM-08', 'violation', where, 'a disagreement needs at least two values from two different sources')
    }
    for (const v of values) if (!sourceById.has(v.source)) add('FM-08', 'violation', where, `value from unknown source "${v.source}"`)
  }

  // FM-09: address and access date are recorded.
  for (const s of sources) {
    if (!s.url && !s.place) add('FM-09', 'violation', s.id, 'no address (url) or place is recorded')
    if (!s.accessed) add('FM-09', 'violation', s.id, 'no access date is recorded')
    else if (!DATE.test(s.accessed)) add('FM-09', 'violation', s.id, `access date "${s.accessed}" is not written as YYYY-MM-DD`)
  }

  // FM-10: a cited reprint is allowed, but has to be one on purpose.
  for (const s of sources) if (s.reprint_of) add('FM-10', 'judgement', s.id, `cited as a reprint of ${s.reprint_of}; could the original be read?`)

  // FM-13: records of failed attempts are complete; a cited address failed before.
  const FAILED = ['url', 'publisher', 'date', 'reason', 'tried', 'consequence']
  for (const [i, f] of (result.failed_attempts ?? []).entries()) {
    const empty = FAILED.filter((k) => !f[k])
    if (empty.length) add('FM-13', 'violation', `failed attempt ${i + 1}`, `missing: ${empty.join(', ')}`)
    const again = sources.find((s) => s.url && f.url && s.url === f.url)
    if (again) add('FM-13', 'warning', again.id, 'this address is recorded as a failed attempt')
  }
  for (const [i, r] of (result.refuted_suspicions ?? []).entries()) {
    const empty = ['suspicion', 'resolution'].filter((k) => !r[k])
    if (empty.length) add('FM-13', 'violation', `refuted suspicion ${i + 1}`, `missing: ${empty.join(', ')}`)
  }

  // FM-14: an access setting is stated; every source says how a reader reaches it.
  if (!result.access_setting) add('FM-14', 'violation', '-', 'no access setting is stated (open, lawful or own-responsibility)')
  else if (!ACCESS_SETTINGS.includes(result.access_setting)) add('FM-14', 'violation', '-', `unknown access setting "${result.access_setting}"`)
  for (const s of sources) {
    if (!s.reader_access) add('FM-14', 'violation', s.id, "the reader's route is not stated")
    else if (!READER_ACCESS.includes(s.reader_access)) add('FM-14', 'violation', s.id, `unknown reader access "${s.reader_access}"`)
    else if (!['open', 'unreachable'].includes(s.reader_access) && !s.conditions) add('FM-14', 'violation', s.id, `"${s.reader_access}" needs its conditions stated`)
    if (result.access_setting === 'open' && s.reader_access && s.reader_access !== 'open') add('FM-14', 'violation', s.id, 'the setting is "open", but this source is not')
    if (result.access_setting === 'own-responsibility' && !s.obtained_via) add('FM-14', 'violation', s.id, 'under "own-responsibility" the route has to be recorded (obtained_via)')
  }

  // FM-15: a finding for every sentence with a claim, changed sentences checked again.
  const checks = result.checks ?? []
  for (const c of checks) {
    if (c.verdict && !VERDICTS.includes(c.verdict)) add('FM-15', 'violation', c.sentence, `unknown verdict "${c.verdict}"`)
    if (c.separate === false) add('FM-15', 'violation', c.sentence, `checked by ${c.checker || 'someone'} who is not separate from the writer`)
  }
  for (const s of withClaim) {
    const own = checks.filter((c) => c.sentence === s.id).sort((a, b) => (a.round ?? 0) - (b.round ?? 0))
    if (own.length === 0) {
      add('FM-15', 'violation', s.id, 'has no finding from a second check')
      continue
    }
    const last = own[own.length - 1]
    if (last.checked_text !== undefined && last.checked_text !== s.text) {
      add('FM-15', 'violation', s.id, 'was changed after its last check and has to be checked again')
      continue
    }
    if (last.verdict !== 'fully') add('FM-15', 'violation', s.id, `the last check found "${last.verdict}"; correct the sentence or remove it`)
    const versions = new Set(own.map((c) => c.checked_text ?? ''))
    if (versions.size > 3) add('FM-15', 'violation', s.id, 'corrected more than twice; a sentence that still fails after the second correction is removed')
    // A number that changed during correction has to be found in the source (the 2311 case of the pilot).
    if (versions.size > 1) {
      const texts = (s.refs ?? []).map((r) => ({ text: pages.get(r.source) ?? r.quote ?? '', lang: sourceById.get(r.source)?.lang }))
      const before = new Set([...versions].filter((v) => v !== s.text).flatMap((v) => numbers(v, lang).map((n) => n.raw)))
      for (const m of missingNumbers(s.text, texts, lang)) {
        if (!before.has(m.raw) && !m.scale) add('FM-15', 'warning', s.id, `"${m.raw}" changed during correction and is not found in the source`)
      }
    }
  }
  for (const [rule, message] of Object.entries(JUDGEMENT_ONLY)) add(rule, 'judgement', '-', message)
  return findings
}

/** Who checked, and how many sentences were changed and removed (FM-15: "what the result states"). */
export function checkSummary(result) {
  const checks = result.checks ?? []
  const present = new Set((result.sentences ?? []).map((s) => s.id))
  const versions = new Map()
  for (const c of checks) versions.set(c.sentence, new Set([...(versions.get(c.sentence) ?? []), c.checked_text]))
  return {
    checkers: [...new Set(checks.map((c) => c.checker).filter(Boolean))],
    changed: [...versions].filter(([id, v]) => present.has(id) && v.size > 1).length,
    // A checked sentence that is no longer in the text was removed.
    removed: new Set(checks.filter((c) => !present.has(c.sentence)).map((c) => c.sentence)).size,
  }
}
