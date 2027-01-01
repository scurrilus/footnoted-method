// Shared functions for drawing a sample, annotating it and comparing the verdicts.
import { readFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { ROOT, fingerprint, random, readJsonl } from './lib.mjs'

export const VERDICTS = ['fully', 'partly', 'not']
const abs = (file) => (isAbsolute(file) ? file : join(ROOT, file))

/** Selects cases of one file. `filter` is all, supported, errors, origin=NAME, or objected-sound=RESULT.json. */
export function selectCases(cases, filter = 'all') {
  if (filter === 'all') return cases
  const origin = /^origin=(.+)$/.exec(filter)
  if (origin) return cases.filter((c) => c.origin === origin[1])
  if (filter === 'supported') return cases.filter((c) => c.supported === true)
  if (filter === 'errors') return cases.filter((c) => c.supported === false)
  const verdictsOf = (path) => new Map(JSON.parse(readFileSync(abs(path), 'utf8')).answers.map((a) => [a.id, a.verdict]))
  const only = /^objected-sound-only=([^,]+),(.+)$/.exec(filter)
  if (only) {
    // Sound by the solution, objected to by the first run and accepted by the second:
    // what a change between the runs, such as the rules, turned into an objection.
    const [a, b] = [verdictsOf(only[1]), verdictsOf(only[2])]
    return cases.filter((c) => c.supported === true && a.has(c.id) && a.get(c.id) !== 'fully' && b.get(c.id) === 'fully')
  }
  const m = /^objected-sound=(.+)$/.exec(filter)
  if (m) {
    // Sound by the solution, objected to by a run: where reader and solution disagree.
    const answers = verdictsOf(m[1])
    return cases.filter((c) => c.supported === true && answers.has(c.id) && answers.get(c.id) !== 'fully')
  }
  throw new Error(`unknown filter "${filter}"`)
}

/** Draws `count` cases at random, repeatable with the seed. */
export function draw(cases, count, seed) {
  const next = random(seed)
  return cases.map((c) => [next(), c]).sort((a, b) => a[0] - b[0]).slice(0, count).map(([, c]) => c)
}

/** The cases of a sample manifest, each with the file it comes from. */
export function loadSample(manifest) {
  const out = []
  for (const s of manifest.strata) {
    const text = readFileSync(abs(s.file), 'utf8')
    if (fingerprint(text) !== s.fingerprint) throw new Error(`${s.file} has changed since the sample was drawn`)
    const byId = new Map(readJsonl(abs(s.file)).map((c) => [c.id, c]))
    for (const id of s.ids) {
      if (!byId.has(id)) throw new Error(`${id} is missing from ${s.file}`)
      out.push({ ...byId.get(id), set: s.file })
    }
  }
  return out
}

/** The last verdict of every case in an annotation file. Later lines replace earlier ones. */
export function latest(rows) {
  const out = new Map()
  for (const r of rows) if (VERDICTS.includes(r.verdict)) out.set(r.id, r)
  return out
}

const objection = (verdict) => verdict !== 'fully'

/** Cohen's kappa for two lists of yes/no decisions. Null if it is undefined. */
export function kappa(pairs) {
  const n = pairs.length
  if (n === 0) return null
  const same = pairs.filter(([a, b]) => a === b).length / n
  const pa = pairs.filter(([a]) => a).length / n
  const pb = pairs.filter(([, b]) => b).length / n
  const expected = pa * pb + (1 - pa) * (1 - pb)
  return expected === 1 ? null : (same - expected) / (1 - expected)
}

/**
 * The people's verdict for each case: objection or not. Where the two
 * annotators agree, that is it. Where they disagree, the adjudication decides.
 * Cases without an adjudication stay open.
 */
export function gold(a, b, adjudication = new Map()) {
  const out = new Map()
  const open = []
  for (const [id, x] of a) {
    const y = b.get(id)
    if (!y) continue
    if (objection(x.verdict) === objection(y.verdict)) out.set(id, { objected: objection(x.verdict), by: 'agreement' })
    else if (adjudication.has(id)) out.set(id, { objected: objection(adjudication.get(id).verdict), by: 'adjudication' })
    else open.push(id)
  }
  return { gold: out, open }
}

/** How a set of verdicts compares with the people's: kappa, objections to errors and to sound statements. */
export function againstGold(goldMap, verdicts) {
  const pairs = []
  let hits = 0
  let errors = 0
  let alarms = 0
  let sound = 0
  for (const [id, g] of goldMap) {
    if (!verdicts.has(id)) continue
    const objected = objection(verdicts.get(id))
    pairs.push([g.objected, objected])
    if (g.objected) {
      errors += 1
      hits += objected
    } else {
      sound += 1
      alarms += objected
    }
  }
  return { n: pairs.length, kappa: kappa(pairs), p1: { hits, n: errors }, p2: { hits: alarms, n: sound } }
}

/** CSV with a separator of choice, quoted where needed, with a BOM so that spreadsheet programs read UTF-8. */
export function toCsv(rows, columns, sep = ';') {
  const cell = (v) => {
    const s = v === undefined || v === null ? '' : String(v)
    return /["\n\r]/.test(s) || s.includes(sep) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return `﻿${[columns.join(sep), ...rows.map((r) => columns.map((c) => cell(r[c])).join(sep))].join('\r\n')}\r\n`
}

/** Reads CSV as written above or by a spreadsheet program. The separator is taken from the header. */
export function parseCsv(text) {
  const src = text.replace(/^﻿/, '')
  const header = src.slice(0, src.search(/\r?\n/))
  const sep = [';', ',', '\t'].sort((a, b) => header.split(b).length - header.split(a).length)[0]
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"'
        i += 1
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === sep) {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += ch
  }
  if (cell || row.length) rows.push([...row, cell])
  const [names, ...data] = rows.filter((r) => r.some((c) => c !== ''))
  return data.map((r) => Object.fromEntries(names.map((n, i) => [n.trim(), (r[i] ?? '').trim()])))
}
