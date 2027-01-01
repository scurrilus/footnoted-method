// Measures the number check of FM-07 on cases of the benchmark.
//
//   node tool/measure-numbers.mjs [--cases benchmark/cases/open.jsonl ...] [--origin natural] [--misses]
//
// --cases can be given more than once; the files are counted together.
// --origin keeps only the cases of one origin, such as the forge's natural ones.
//
// The script objects to a case if a number of the statement is not in the
// passage. "strict" counts warnings only, "broad" also counts the numbers that
// are close to one in the passage and hedged ("about"), which a person would
// have to judge. Free, no model is called.
import { parseArgs } from 'node:util'
import { interval, readJsonl } from '../benchmark/lib.mjs'
import { missingNumbers } from './numbers.mjs'

const { values: o } = parseArgs({
  options: {
    cases: { type: 'string', multiple: true, default: [new URL('../benchmark/cases/open.jsonl', import.meta.url).pathname] },
    origin: { type: 'string' },
    misses: { type: 'boolean', default: false },
  },
})

const rows = new Map()
const misses = []
for (const c of o.cases.flatMap((f) => readJsonl(f)).filter((c) => !o.origin || c.origin === o.origin)) {
  // The passage is read in the language its words show, as the tool does without lang=.
  const missing = missingNumbers(c.statement, [c.passage], c.lang ?? 'en')
  const strict = missing.some((m) => !m.close && !m.scale)
  const broad = missing.length > 0 // also what a person would have to judge
  const row = c.supported ? 'sound (false alarms)' : c.kind
  const r = rows.get(row) ?? { n: 0, strict: 0, broad: 0 }
  r.n += 1
  r.strict += strict
  r.broad += broad
  rows.set(row, r)
  if (o.misses && (c.supported ? broad : !strict) && ['none', 'year', 'number', 'magnitude'].includes(c.kind)) {
    misses.push(`${c.id} ${c.kind}: ${c.statement}\n  missing: ${missing.map((m) => m.raw).join(', ') || '-'}\n  passage: ${c.passage}`)
  }
}

const pct = (h, n) => `${((100 * h) / n).toFixed(1)} %`
const ci = (h, n) => interval(h, n).map((x) => `${(100 * x).toFixed(1)}`).join(' to ')
console.log('| Cases | n | objected, strict | objected, broad | 95 % interval, strict |\n|---|---|---|---|---|')
const order = ['sound (false alarms)', 'year', 'number', 'magnitude']
for (const name of [...order.filter((k) => rows.has(k)), ...[...rows.keys()].filter((k) => !order.includes(k)).sort()]) {
  const r = rows.get(name)
  console.log(`| ${name} | ${r.n} | ${r.strict} (${pct(r.strict, r.n)}) | ${r.broad} (${pct(r.broad, r.n)}) | ${ci(r.strict, r.n)} % |`)
}
if (o.misses) console.log(`\n${misses.join('\n\n')}`)
