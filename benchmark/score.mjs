// Compares recorded verdicts with the solution.
//
//   node benchmark/score.mjs benchmark/results/A.json [benchmark/results/B.json ...] [--cases FILE] [--misses]
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { ROOT, agreement, fingerprint, interval, readJsonl, score } from './lib.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    cases: { type: 'string', default: `${ROOT}/benchmark/cases/open.jsonl` },
    misses: { type: 'boolean', default: false },
  },
})
const cases = readJsonl(o.cases)
const mark = fingerprint(readFileSync(o.cases, 'utf8'))
const runs = positionals.map((path) => ({ path, ...JSON.parse(readFileSync(path, 'utf8')) }))
if (runs.length === 0) {
  console.error('name at least one result file')
  process.exit(2)
}
for (const r of runs) {
  if (r.cases !== mark) {
    console.error(`${r.path} was made with a different set of cases`)
    process.exit(1)
  }
}

const percent = (x) => `${(100 * x).toFixed(1)} %`
for (const r of runs) {
  const { groups, unanswered } = score(cases, r.answers)
  console.log(`\n${r.path}\n${r.model}, ${r.rules === false ? 'without rules' : 'with rules'}, instructions ${r.instructions}, ${unanswered} unanswered\n`)
  if (r.problems) console.log(`INCOMPLETE, must not be used: ${r.problems.join('; ')}\n`)
  if (r.uncommitted_changes) console.log(`Made with uncommitted changes to the rules or the scripts, on top of ${r.commit}\n`)
  console.log('| | Objected | Of | Share | 95 % interval |\n|---|---|---|---|---|')
  const order = ['P1 more than the source', 'P1 mechanical', 'P2']
  const names = [...order.filter((n) => groups.has(n)), ...[...groups.keys()].filter((n) => !order.includes(n)).sort()]
  for (const name of names) {
    const { hits, n } = groups.get(name)
    const [low, high] = interval(hits, n)
    console.log(`| ${name} | ${hits} | ${n} | ${percent(hits / n)} | ${percent(low)} to ${percent(high)} |`)
  }
  if (o.misses) {
    const given = new Map(r.answers.map((a) => [a.id, a]))
    for (const c of cases) {
      const a = given.get(c.id)
      if (!a || (a.verdict === 'fully') === c.supported) continue
      console.log(`\n${c.id} ${c.kind} -> ${a.verdict}: ${a.reason}\n  statement: ${c.statement}\n  passage:   ${String(c.passage).slice(0, 600)}`)
    }
  }
}
for (let i = 1; i < runs.length; i += 1) {
  const { same, n } = agreement(cases, runs[0].answers, runs[i].answers)
  console.log(`\nSame decision in ${runs[0].path} and ${runs[i].path}: ${same} of ${n} (${percent(same / n)})`)
}
