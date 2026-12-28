import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const RULES = ['FM-03', 'FM-04', 'FM-07']
export const VERDICTS = ['fully', 'partly', 'not']
const MECHANICAL = ['year', 'number', 'magnitude', 'swapped-evidence']

export const readJsonl = (path) =>
  readFileSync(path, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line))

/** The "Rule" section of each tested rule, taken from method/ so that changing a rule changes the test. */
export function ruleText() {
  return RULES.map((id) => {
    const text = readFileSync(`${ROOT}/method/${id}.md`, 'utf8')
    const title = /^# (.+)$/m.exec(text)[1]
    const rule = /^## Rule\n([\s\S]*?)(?=^## )/m.exec(text)[1].trim()
    return `### ${title}\n\n${rule}`
  }).join('\n\n')
}

/** With `rules: false` only the task remains. That is the comparison: what do the rules add? */
export function instructions({ rules = true } = {}) {
  const text = readFileSync(`${ROOT}/benchmark/prompt.md`, 'utf8')
  return rules ? text.replace('{{rules}}', ruleText()) : text.replace(/ Apply\nthese rules:\n\n\{\{rules\}\}\n/, '\n')
}

/** Identifies the exact wording a run was made with. */
export const fingerprint = (text) => createHash('sha256').update(text).digest('hex').slice(0, 12)

/** What the reader gets to see. The solution and the kind of error stay out. */
export const visible = ({ id, title, context, passage, statement }) => ({ id, source: title, context, passage, statement })

/** Small seeded generator, so that a run can be repeated in the same order. */
export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Splits cases into batches. Cases of one pair never meet: side by side, they would give each other away. */
export function batches(cases, size, seed) {
  const next = random(seed)
  const order = cases.map((c) => [next(), c]).sort((a, b) => a[0] - b[0]).map(([, c]) => c)
  const count = Math.ceil(cases.length / size)
  const out = Array.from({ length: count }, () => [])
  const pairOf = (c) => c.pair ?? c.id
  for (const c of order) {
    const free = out.filter((b) => !b.some((o) => pairOf(o) === pairOf(c)))
    if (free.length === 0) throw new Error('batch size too large to keep pairs apart')
    free.sort((a, b) => a.length - b.length)[0].push(c)
  }
  return out
}

/** Reads the answer of a model. Anything missing or malformed is reported, never guessed. */
export function parseAnswer(text, ids) {
  const start = text.indexOf('[')
  const end = text.lastIndexOf(']')
  let list
  try {
    list = JSON.parse(text.slice(start, end + 1))
  } catch {
    return { answers: [], missing: [...ids] }
  }
  const answers = []
  const seen = new Set()
  for (const a of Array.isArray(list) ? list : []) {
    if (!ids.includes(a?.id) || seen.has(a.id) || !VERDICTS.includes(a.verdict)) continue
    seen.add(a.id)
    answers.push({ id: a.id, verdict: a.verdict, reason: String(a.reason ?? '') })
  }
  return { answers, missing: ids.filter((id) => !seen.has(id)) }
}

/**
 * Reasons why a run must not be used. Many unanswered cases usually mean that
 * the command failed, for example because the CLI was not logged in.
 */
export function problems({ asked, unanswered, calls, failedCalls, maxUnanswered }) {
  const out = []
  if (asked === 0) out.push('no case was asked')
  else if (unanswered / asked > maxUnanswered) {
    out.push(`${unanswered} of ${asked} cases unanswered, more than ${+(100 * maxUnanswered).toFixed(1)} %`)
  }
  if (calls > 0 && failedCalls === calls) out.push(`all ${calls} calls of the command failed`)
  return out
}

/** 95 % Wilson interval. */
export function interval(hits, n) {
  if (n === 0) return [0, 1]
  const z = 1.959964
  const p = hits / n
  const d = 1 + (z * z) / n
  const m = p + (z * z) / (2 * n)
  const s = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))
  return [Math.max(0, (m - s) / d), Math.min(1, (m + s) / d)]
}

/** P1 per kind of error, P2 for sound statements. Unanswered cases are counted separately. */
export function score(cases, answers) {
  const verdict = new Map(answers.map((a) => [a.id, a.verdict]))
  const groups = new Map()
  const add = (name, objected) => {
    const g = groups.get(name) ?? { hits: 0, n: 0 }
    g.n += 1
    if (objected) g.hits += 1
    groups.set(name, g)
  }
  let unanswered = 0
  for (const c of cases) {
    if (!verdict.has(c.id)) {
      unanswered += 1
      continue
    }
    const objected = verdict.get(c.id) !== 'fully'
    if (c.supported) add('P2', objected)
    else {
      add(MECHANICAL.includes(c.kind) ? 'P1 mechanical' : 'P1 more than the source', objected)
      add(c.kind, objected)
    }
  }
  return { groups, unanswered }
}

/** How often two runs on the same cases reach the same decision (objection or none). */
export function agreement(cases, a, b) {
  const va = new Map(a.map((x) => [x.id, x.verdict !== 'fully']))
  const vb = new Map(b.map((x) => [x.id, x.verdict !== 'fully']))
  const both = cases.filter((c) => va.has(c.id) && vb.has(c.id))
  return { same: both.filter((c) => va.get(c.id) === vb.get(c.id)).length, n: both.length }
}
