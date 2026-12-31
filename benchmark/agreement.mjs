// Compares the verdicts of people with each other, with the solutions and with
// model runs. This is how "people as the standard" is measured.
//
//   node benchmark/agreement.mjs --sample benchmark/annotations/NAME.json --a AB --b CD \
//     [--adjudication C] [--result benchmark/results/RUN.json ...] [--gold-out FILE]
//
// Only "objection or not" is compared, as in the benchmark: `partly` and `not`
// are both objections. The criterion is fixed in benchmark/preregistration-1.0.md.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { againstGold, gold, kappa, latest, loadSample } from './annotate-lib.mjs'
import { interval, readJsonl } from './lib.mjs'

/** From the preregistration: a judge counts as confirmed by people if both hold. */
const CRITERION = { kappaMargin: 0.05, maxP2: 0.1 }

const { values: o } = parseArgs({
  options: {
    sample: { type: 'string' },
    a: { type: 'string' },
    b: { type: 'string' },
    adjudication: { type: 'string' },
    result: { type: 'string', multiple: true, default: [] },
    'gold-out': { type: 'string' },
  },
})
if (!o.sample || !o.a || !o.b) {
  console.error('--sample, --a and --b are required')
  process.exit(2)
}
const base = o.sample.replace(/\.json$/, '')
const read = (path) => {
  if (!existsSync(path)) {
    console.error(`${path} does not exist`)
    process.exit(2)
  }
  return latest(readJsonl(path))
}
const cases = loadSample(JSON.parse(readFileSync(o.sample, 'utf8')))
const A = read(`${base}.${o.a}.jsonl`)
const B = read(`${base}.${o.b}.jsonl`)
const C = o.adjudication ? read(`${base}.${o.adjudication}.adjudication.jsonl`) : new Map()

const pct = (h, n) => (n ? `${((100 * h) / n).toFixed(1)} %` : '-')
const ci = (h, n) => (n ? interval(h, n).map((x) => (100 * x).toFixed(1)).join(' to ') + ' %' : '-')
const k = (x) => (x === null ? 'undefined' : x.toFixed(3))

const both = cases.filter((c) => A.has(c.id) && B.has(c.id))
const objected = (m, id) => m.get(id).verdict !== 'fully'
const humanKappa = kappa(both.map((c) => [objected(A, c.id), objected(B, c.id)]))
const same = both.filter((c) => objected(A, c.id) === objected(B, c.id)).length
const sameThree = both.filter((c) => A.get(c.id).verdict === B.get(c.id).verdict).length
console.log(`${cases.length} cases in the sample, ${A.size} judged by ${o.a}, ${B.size} by ${o.b}, ${both.length} by both\n`)
console.log('## People with each other\n')
console.log(`Same decision (objection or not): ${same} of ${both.length} (${pct(same, both.length)}), Cohen's kappa ${k(humanKappa)}`)
console.log(`Same verdict of three (fully, partly, not): ${sameThree} of ${both.length}`)
const unsure = both.filter((c) => A.get(c.id).unsure || B.get(c.id).unsure).length
console.log(`Marked unsure by at least one: ${unsure}`)

const { gold: G, open } = gold(A, B, C)
console.log(`\nPeople's verdict: ${G.size} cases (${[...G.values()].filter((g) => g.by === 'adjudication').length} by adjudication), ${open.length} disagreements still open`)

// How often people see a case differently from its solution, for each file.
console.log('\n## Solutions against the people\n')
console.log('| File | Cases | Solution differs | Share | 95 % interval | errors by solution, sound by people | sound by solution, errors by people |\n|---|---|---|---|---|---|---|')
const files = [...new Set(cases.map((c) => c.set))]
for (const file of files) {
  const own = cases.filter((c) => c.set === file && G.has(c.id) && typeof c.supported === 'boolean')
  const differ = own.filter((c) => G.get(c.id).objected === c.supported)
  const toSound = differ.filter((c) => !c.supported).length
  console.log(`| ${file} | ${own.length} | ${differ.length} | ${pct(differ.length, own.length)} | ${ci(differ.length, own.length)} | ${toSound} | ${differ.length - toSound} |`)
}

if (o.result.length) {
  console.log('\n## Model runs against the people\n')
  console.log(`Criterion: kappa at least ${k(humanKappa === null ? null : humanKappa - CRITERION.kappaMargin)} (people's kappa minus ${CRITERION.kappaMargin}), false alarms at most ${100 * CRITERION.maxP2} %\n`)
  console.log('| Run | Cases | Kappa | Errors objected to | Sound objected to | Criterion |\n|---|---|---|---|---|---|')
  for (const path of o.result) {
    const run = JSON.parse(readFileSync(path, 'utf8'))
    const r = againstGold(G, new Map(run.answers.map((a) => [a.id, a.verdict])))
    const met = r.kappa !== null && humanKappa !== null && r.kappa >= humanKappa - CRITERION.kappaMargin && r.p2.n > 0 && r.p2.hits / r.p2.n <= CRITERION.maxP2
    console.log(`| ${path} (${run.model}, ${run.rules === false ? 'without' : 'with'} rules) | ${r.n} | ${k(r.kappa)} | ${r.p1.hits} of ${r.p1.n} (${ci(r.p1.hits, r.p1.n)}) | ${r.p2.hits} of ${r.p2.n} (${ci(r.p2.hits, r.p2.n)}) | ${r.n === 0 ? 'no common cases' : met ? 'met' : 'not met'} |`)
  }
}

if (o['gold-out']) {
  const rows = cases.filter((c) => G.has(c.id)).map((c) => ({ id: c.id, set: c.set, objected: G.get(c.id).objected, by: G.get(c.id).by }))
  writeFileSync(o['gold-out'], rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  console.log(`\nPeople's verdicts written to ${o['gold-out']}`)
}
