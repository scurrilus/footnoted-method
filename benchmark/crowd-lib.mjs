// Shared functions for the crowd annotation: packages, submissions and agreement.
import { random } from './random.mjs'

export const FORM = 'crowd-1'
export const VERDICTS = ['fully', 'partly', 'not']

/**
 * Packages for the crowd. Every case of `cases` lands in `votes` packages, never
 * twice in one. Each package also gets `controlSize` control cases; a control is
 * used at most as often as needed to fill all packages evenly. Repeatable with
 * the seed.
 */
export function buildPackages(cases, controls, { votes = 3, size = 8, controlSize = 4, seed = 1 } = {}) {
  const next = random(seed)
  const shuffle = (xs) => xs.map((x) => [next(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x)
  const slots = Array.from({ length: votes }, () => shuffle(cases)).flat()
  const packages = []
  for (const id of slots) {
    let p = packages.find((x) => x.cases.length < size && !x.cases.includes(id))
    if (!p) {
      p = { cases: [] }
      packages.push(p)
    }
    p.cases.push(id)
  }
  // The last package may be short; it is filled with cases that then get one more vote.
  const last = packages.at(-1)
  for (const id of shuffle(cases)) if (last.cases.length < size && !last.cases.includes(id)) last.cases.push(id)
  let pool = []
  for (const p of packages) {
    p.controls = []
    while (p.controls.length < controlSize) {
      if (pool.length === 0) pool = shuffle(controls)
      const id = pool.shift()
      if (!p.controls.includes(id)) p.controls.push(id)
    }
  }
  return packages.map((p, i) => ({ id: `P${String(i + 1).padStart(2, '0')}`, ...p }))
}

/** The order in which a package is shown: cases and controls mixed, the same every time. */
export function packageOrder(p) {
  const next = random([...p.id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 17))
  return [...p.cases, ...p.controls].map((id) => [next(), id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id)
}

/**
 * Reads a submission from the body of an issue. Returns { package, answers } or
 * an error. Every case of the package must be answered, with a valid verdict.
 */
export function parseSubmission(body, manifest) {
  const m = /```json\s*([\s\S]*?)```/.exec(body ?? '')
  if (!m) return { error: 'no JSON block' }
  let data
  try {
    data = JSON.parse(m[1])
  } catch {
    return { error: 'the JSON block does not parse' }
  }
  if (data.form !== FORM || data.sample !== manifest.name) return { error: 'another form or sample' }
  const p = manifest.packages.find((x) => x.id === data.package)
  if (!p) return { error: `unknown package ${data.package}` }
  const answers = Array.isArray(data.answers) ? data.answers : []
  const ids = [...p.cases, ...p.controls]
  const byId = new Map(answers.filter((a) => VERDICTS.includes(a?.v)).map((a) => [a.id, a]))
  if (ids.some((id) => !byId.has(id))) return { error: 'not every case of the package is answered' }
  return {
    package: p.id,
    answers: ids.map((id) => {
      const a = byId.get(id)
      return { id, verdict: a.v, unsure: a.u === true, reason: String(a.r ?? '').slice(0, 300), seconds: Number(a.s) || 0, control: p.controls.includes(id) }
    }),
  }
}

/**
 * Krippendorff's alpha for nominal data. `units` is a list of lists of values,
 * one list per case; cases with fewer than two values are left out. Null if it
 * is undefined.
 */
export function alphaNominal(units) {
  const usable = units.filter((u) => u.length >= 2)
  const counts = new Map()
  let observed = 0
  let n = 0
  for (const u of usable) {
    const m = u.length
    const by = new Map()
    for (const v of u) by.set(v, (by.get(v) ?? 0) + 1)
    for (const [v, c] of by) counts.set(v, (counts.get(v) ?? 0) + c)
    n += m
    // Disagreeing ordered pairs within the case, weighted by 1 / (m - 1).
    let agree = 0
    for (const c of by.values()) agree += c * (c - 1)
    observed += (m * (m - 1) - agree) / (m - 1)
  }
  if (n < 2) return null
  let expectedAgree = 0
  for (const c of counts.values()) expectedAgree += c * (c - 1)
  const expected = (n * (n - 1) - expectedAgree) / (n - 1)
  if (expected === 0) return null
  return 1 - observed / expected
}

/** The majority of a list of values, or null on a tie. */
export function majority(values) {
  const by = new Map()
  for (const v of values) by.set(v, (by.get(v) ?? 0) + 1)
  const sorted = [...by].sort((a, b) => b[1] - a[1])
  if (sorted.length === 0 || (sorted.length > 1 && sorted[0][1] === sorted[1][1])) return null
  return sorted[0][0]
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0
}

/**
 * Which submissions count. The first of each account counts; later ones of the
 * same account do not. A submission whose median time per case is under
 * `minSeconds` does not count either.
 */
export function usable(submissions, { minSeconds = 5 } = {}) {
  const seen = new Set()
  return submissions
    .slice()
    .sort((a, b) => (a.created < b.created ? -1 : 1))
    .map((s) => {
      // A deleted account has no login; it cannot be told apart from others and counts on its own.
      if (s.author && seen.has(s.author)) return { ...s, excluded: 'a later submission of the same account' }
      seen.add(s.author)
      if (median(s.answers.map((a) => a.seconds)) < minSeconds) return { ...s, excluded: `median time per case under ${minSeconds} seconds` }
      return s
    })
}

/**
 * The issue for a package sent through the form, for people without a GitHub
 * account. It is built again from the checked answers, so that nothing the
 * browser sends reaches the issue unchecked: reasons lose backticks, so they
 * cannot end the JSON block. `participant` is a random id the browser keeps,
 * the only way to tell two submissions of one person apart.
 */
export function formIssue(data, manifest) {
  if (typeof data?.participant !== 'string' || !/^[a-z0-9-]{8,64}$/.test(data.participant)) return { error: 'no participant id' }
  const answers = (Array.isArray(data.answers) ? data.answers : []).map((a) => ({
    id: String(a?.id ?? ''),
    v: a?.v,
    u: a?.u === true,
    r: String(a?.r ?? '').replace(/`/g, "'").slice(0, 300),
    s: Math.max(0, Math.min(3600, Math.round(Number(a?.s) || 0))),
  }))
  const payload = { form: FORM, sample: manifest.name, package: data.package, via: 'form', participant: data.participant, answers }
  const body = `Verdicts sent through the form on method.footnoted.net, without a GitHub account.\n\n\`\`\`json\n${JSON.stringify(payload)}\n\`\`\`\n`
  const checked = parseSubmission(body, manifest)
  if (checked.error) return { error: checked.error }
  return { title: `[${manifest.name}] package ${checked.package}`, body }
}

/**
 * Who sent a submission: the GitHub account, or for the form the browser's
 * random id. Form issues are all opened by the project's account.
 */
export function submitter(body, login) {
  const m = /```json\s*([\s\S]*?)```/.exec(body ?? '')
  try {
    const data = JSON.parse(m?.[1] ?? '')
    if (data.via === 'form' && typeof data.participant === 'string') return `form:${data.participant}`
  } catch {
    // Not JSON: parseSubmission rejects it anyway.
  }
  return login ?? ''
}

// Wiki markup that leaked into some forge contexts from HTML attributes, before
// tool/quote.mjs read quoted attributes correctly.
const LEAK = /"wt":|\{\{|\}\}|<ref|\\"|<\/span>/

/**
 * The context as the crowd page shows it. The case files stay as they are.
 * Where markup leaked in, only the text after the end of the broken tag is
 * kept; if nothing clean remains, no context is shown.
 */
export function cleanContext(context) {
  const text = String(context ?? '')
  if (!LEAK.test(text)) return text
  const end = Math.max(text.lastIndexOf("'>"), text.lastIndexOf("'/>"))
  const rest = end >= 0 ? text.slice(text.indexOf('>', end) + 1).trim() : ''
  return rest.length >= 20 && !LEAK.test(rest) ? rest : ''
}

const tokens = (text) => [...String(text).matchAll(/[\p{L}\d]+/gu)].map((m) => ({ w: m[0].toLowerCase(), at: m.index }))

/**
 * The rebuilt context cut to the span of the page that the old context covered.
 * The old window was partly filled with markup, so the clean window of the same
 * length reaches further back. The cut is at the earliest place where three
 * words in a row of the new context occur in the old one in the same order, with
 * up to 15 words between them there (template names, the text of a footnote).
 * Footnote marks such as [a] or [2] do not count as words. Without such a place,
 * the new context stays as it is.
 */
export function sameSpan(oldContext, newContext) {
  const clean = String(oldContext ?? '').split(/[{}<>"\[\]|=\\]/).filter((part) => !LEAK.test(part)).join(' ')
  const old = tokens(clean).map((t) => t.w)
  const text = String(newContext)
  const fresh = tokens(text).filter((t) => !(text[t.at - 1] === '[' && text[t.at + t.w.length] === ']'))
  // Whether fresh[j..j+2] occur in old in this order, starting at old[i], with at most 15 words between.
  const chain = (i, j) => {
    let a = i
    for (let n = 1; n < 3; n += 1) {
      let found = -1
      for (let b = a + 1; b <= a + 16 && b < old.length; b += 1) if (old[b] === fresh[j + n].w) { found = b; break }
      if (found < 0) return false
      a = found
    }
    return true
  }
  for (let j = 0; j + 2 < fresh.length; j += 1) {
    for (let i = 0; i < old.length; i += 1) if (old[i] === fresh[j].w && chain(i, j)) return text.slice(fresh[j].at)
  }
  return text
}
