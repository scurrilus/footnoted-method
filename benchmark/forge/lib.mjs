// Pure functions of the case forge, kept apart so that they can be tested without a model.
import { createHash } from 'node:crypto'
import { htmlToText, normalize } from '../../tool/quote.mjs'
import { batches, random } from '../lib.mjs'

export const KINDS = ['reference', 'scope', 'certainty', 'causation', 'addition', 'attribution', 'number', 'unrelated', 'other']
export const VERDICTS = ['fully', 'partly', 'not']

export const shortHash = (text, length = 8) => createHash('sha256').update(text).digest('hex').slice(0, length)

/** The allowlist entry of a URL, or null. A host matches itself and its subdomains. */
export function allowed(url, allow) {
  let host
  try {
    const u = new URL(url)
    if (!/^https?:$/.test(u.protocol)) return null
    host = u.hostname.replace(/^www\./, '')
  } catch {
    return null
  }
  return allow.hosts.find((h) => host === h.host || host.endsWith(`.${h.host}`)) ?? null
}

/** Whether robots.txt lets any program fetch a path. Reads only the group for "*". */
export function robotsAllow(robots, path) {
  let applies = false
  let inGroup = false
  const rules = []
  for (const raw of String(robots).split('\n')) {
    const line = raw.replace(/#.*/, '').trim()
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line)
    if (!m) continue
    const key = m[1].toLowerCase()
    if (key === 'user-agent') {
      if (!inGroup) applies = false
      inGroup = true
      if (m[2].trim() === '*') applies = true
      continue
    }
    inGroup = false
    if (applies && (key === 'disallow' || key === 'allow') && m[2]) rules.push({ allow: key === 'allow', prefix: m[2].trim() })
  }
  // The longest matching rule wins, as in RFC 9309.
  const match = rules.filter((r) => path.startsWith(r.prefix.replace(/\*$/, ''))).sort((a, b) => b.prefix.length - a.prefix.length)[0]
  return match ? match.allow : true
}

export const pageTitle = (html) => htmlToText(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').replace(/\s+/g, ' ').trim()

const words = (text) => new Set(normalize(text).toLowerCase().match(/[\p{L}\d]{3,}/gu) ?? [])

/**
 * The passage of a page that is closest to a quote that was not found word for
 * word: one or two sentences with the largest share of the quote's words.
 */
export function closestPassage(quote, page) {
  const target = words(quote)
  if (target.size === 0) return { passage: '', score: 0 }
  const sentences = normalize(page).split(/(?<=[.!?])\s+(?=[\p{Lu}\d"])/u)
  let best = { passage: '', score: 0 }
  for (let i = 0; i < sentences.length; i += 1) {
    for (const span of [1, 2]) {
      const passage = sentences.slice(i, i + span).join(' ')
      if (passage.length > 800) continue
      const have = words(passage)
      const shared = [...target].filter((w) => have.has(w)).length
      // Share of the quote that is covered, minus a little for every extra word.
      const score = shared / target.size - 0.002 * Math.max(0, have.size - target.size)
      if (score > best.score) best = { passage, score }
    }
  }
  return best
}

/**
 * Decides a judged case. Unanimous verdicts decide; anything else, and every
 * case whose subject is unclear, goes to people.
 */
export function triage(c, min) {
  const panel = c.panel ?? []
  if (panel.length < min) return { status: 'pending' }
  const n = panel.length
  if (panel.some((p) => p.unclear_reference)) return { status: 'borderline', why: 'unclear reference' }
  const fully = panel.filter((p) => p.verdict === 'fully').length
  if (fully === n) return { status: 'decided', supported: true, kind: 'none', agreement: `${n}/${n}` }
  if (fully === 0) {
    const counts = new Map()
    for (const p of panel) counts.set(p.kind, (counts.get(p.kind) ?? 0) + 1)
    const kind = [...counts].sort((a, b) => b[1] - a[1] || KINDS.indexOf(a[0]) - KINDS.indexOf(b[0]))[0][0]
    return { status: 'decided', supported: false, kind: KINDS.includes(kind) ? kind : 'other', agreement: `${n}/${n}` }
  }
  return { status: 'borderline', why: `${fully} of ${n} judged fully` }
}

/** Splits groups (a pair, or a single case) into a public and a sealed part. */
export function splitHoldout(cases, share, seed) {
  const group = (c) => c.pair ?? c.id
  const keys = [...new Set(cases.map(group))].sort()
  const next = random(seed)
  const order = keys.map((k) => [next(), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k)
  const sealed = new Set(order.slice(0, Math.round(order.length * share)))
  return {
    open: cases.filter((c) => !sealed.has(group(c))),
    holdout: cases.filter((c) => sealed.has(group(c))),
  }
}

/** Reads a judge's answer. Only well-formed entries for asked cases are kept. */
export function parseJudgements(list, ids) {
  const out = []
  const seen = new Set()
  for (const a of Array.isArray(list) ? list : []) {
    if (!ids.includes(a?.id) || seen.has(a.id) || !VERDICTS.includes(a.verdict)) continue
    seen.add(a.id)
    out.push({
      id: a.id,
      verdict: a.verdict,
      kind: a.verdict === 'fully' ? 'none' : KINDS.includes(a.kind) ? a.kind : 'other',
      unclear_reference: a.unclear_reference === true,
      reason: String(a.reason ?? '').slice(0, 300),
    })
  }
  return out
}

/** The fields a published case keeps. */
export const publicCase = (c) => ({
  id: c.id,
  title: c.title,
  context: c.context ?? '',
  passage: c.passage,
  statement: c.statement,
  supported: c.supported,
  kind: c.kind,
  ...(c.pair !== undefined ? { pair: c.pair } : {}),
  origin: c.origin,
  lang: c.lang,
  license: c.license,
  url: c.url,
  accessed: c.accessed,
  agreement: c.agreement,
  panel: (c.panel ?? []).map((p) => ({ judge: p.judge, verdict: p.verdict })),
  ...(c.screen ? { screen: { reader: c.screen.reader, verdict: c.screen.verdict } } : {}),
})

/**
 * Batches as in run.mjs, with cases of one pair kept apart. If a pair has more
 * members than there would be batches, the batches get smaller.
 */
export function groupBatches(cases, size, seed) {
  if (cases.length === 0) return []
  const counts = new Map()
  for (const c of cases) counts.set(c.pair ?? c.id, (counts.get(c.pair ?? c.id) ?? 0) + 1)
  const largest = Math.max(...counts.values())
  let s = size
  while (s > 1 && Math.ceil(cases.length / s) < largest) s -= 1
  return batches(cases, s, seed)
}
