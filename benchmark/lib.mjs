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
export function ruleText(ids = RULES) {
  return ids.map((id) => {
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

/**
 * A pair is solved if its sound statement is accepted and every faulty one is
 * objected to. Objecting to everything solves no pair. Pairs with an unanswered
 * case are left out.
 */
export function pairs(cases, answers) {
  const verdict = new Map(answers.map((a) => [a.id, a.verdict]))
  const groups = new Map()
  for (const c of cases) if (c.pair !== undefined) groups.set(c.pair, [...(groups.get(c.pair) ?? []), c])
  let hits = 0
  let n = 0
  for (const group of groups.values()) {
    if (!group.some((c) => c.supported) || !group.some((c) => !c.supported)) continue
    if (!group.every((c) => verdict.has(c.id))) continue
    n += 1
    if (group.every((c) => (verdict.get(c.id) === 'fully') === c.supported)) hits += 1
  }
  return { hits, n }
}

/** Exact two-sided McNemar test: `b` cases objected to only in one run, `c` only in the other. */
export function mcnemar(b, c) {
  const n = b + c
  if (n === 0) return 1
  // Binomial terms in logarithms, so that large n does not underflow.
  let logChoose = 0
  let tail = 0
  for (let k = 0; k <= Math.min(b, c); k += 1) {
    tail += Math.exp(logChoose + n * Math.log(0.5))
    logChoose += Math.log(n - k) - Math.log(k + 1)
  }
  return Math.min(1, 2 * tail)
}

/**
 * Compares two runs on the same cases, for faulty and for sound statements
 * apart: in how many cases only one of them objected, and whether that can be
 * chance. Also Cohen's kappa over all cases, null if it is undefined because
 * both runs made the same single decision everywhere.
 */
export function compare(cases, a, b) {
  const va = new Map(a.map((x) => [x.id, x.verdict !== 'fully']))
  const vb = new Map(b.map((x) => [x.id, x.verdict !== 'fully']))
  const both = cases.filter((c) => va.has(c.id) && vb.has(c.id))
  const side = (list) => {
    const onlyA = list.filter((c) => va.get(c.id) && !vb.get(c.id)).length
    const onlyB = list.filter((c) => !va.get(c.id) && vb.get(c.id)).length
    return { onlyA, onlyB, p: mcnemar(onlyA, onlyB) }
  }
  const n = both.length
  const same = both.filter((c) => va.get(c.id) === vb.get(c.id)).length
  const pa = both.filter((c) => va.get(c.id)).length / n
  const pb = both.filter((c) => vb.get(c.id)).length / n
  const expected = pa * pb + (1 - pa) * (1 - pb)
  return {
    n,
    same,
    kappa: n === 0 || expected === 1 ? null : (same / n - expected) / (1 - expected),
    faulty: side(both.filter((c) => !c.supported)),
    sound: side(both.filter((c) => c.supported)),
  }
}

/**
 * Adds fields from extra rows to the cases, matched by id. The case's own
 * fields win, so extra rows cannot change a solution.
 */
export function withMeta(cases, rows) {
  const extra = new Map(rows.map((r) => [r.id, r]))
  return cases.map((c) => ({ ...extra.get(c.id), ...c }))
}

/** The cases split by the value of one field, sorted by value. Cases without it go under "(none)". */
export function splitBy(cases, field) {
  const groups = new Map()
  for (const c of cases) {
    const value = c[field] === undefined || c[field] === null ? '(none)' : String(c[field])
    groups.set(value, [...(groups.get(value) ?? []), c])
  }
  return new Map([...groups].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
}

/** Every verdict, by kind of error. "sound" holds the supported statements. */
export function verdicts(cases, answers) {
  const verdict = new Map(answers.map((a) => [a.id, a.verdict]))
  const table = new Map()
  for (const c of cases) {
    const row = c.supported ? 'sound' : c.kind
    const counts = table.get(row) ?? { fully: 0, partly: 0, not: 0, unanswered: 0 }
    counts[verdict.get(c.id) ?? 'unanswered'] += 1
    table.set(row, counts)
  }
  return table
}
