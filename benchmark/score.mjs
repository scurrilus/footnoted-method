// Compares recorded verdicts with the solution.
//
//   node benchmark/score.mjs benchmark/results/A.json [benchmark/results/B.json ...] [--cases FILE] [--misses] [--verdicts]
//     [--by FIELD ...] [--meta FILE]
//
// With two or more files, every further run is compared with the first.
// --by splits the results by a field of the cases, such as origin or lang.
// --meta adds fields from a JSONL file with the same ids, such as writer.
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { ROOT, compare, fingerprint, interval, pairs, readJsonl, score, splitBy, verdicts, withMeta } from './lib.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    cases: { type: 'string', default: `${ROOT}/benchmark/cases/open.jsonl` },
    misses: { type: 'boolean', default: false },
    verdicts: { type: 'boolean', default: false },
    by: { type: 'string', multiple: true, default: [] },
    meta: { type: 'string' },
  },
})
const cases = o.meta ? withMeta(readJsonl(o.cases), readJsonl(o.meta)) : readJsonl(o.cases)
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
  for (const field of o.by) {
    console.log(`\nBy ${field}:\n\n| ${field} | | Objected | Of | Share | 95 % interval |\n|---|---|---|---|---|---|`)
    for (const [value, part] of splitBy(cases, field)) {
      const { groups: g } = score(part, r.answers)
      for (const name of order.filter((n) => g.has(n))) {
        const { hits, n } = g.get(name)
        const [low, high] = interval(hits, n)
        console.log(`| ${value} | ${name} | ${hits} | ${n} | ${percent(hits / n)} | ${percent(low)} to ${percent(high)} |`)
      }
    }
  }
  const solved = pairs(cases, r.answers)
  if (solved.n > 0) {
    const [low, high] = interval(solved.hits, solved.n)
    console.log(`\nPairs solved (sound statement accepted, every faulty one objected to): ${solved.hits} of ${solved.n}, ${percent(solved.hits / solved.n)}, ${percent(low)} to ${percent(high)}`)
  }
  if (o.verdicts) {
    console.log('\n| | fully | partly | not | unanswered |\n|---|---|---|---|---|')
    const table = verdicts(cases, r.answers)
    const rows = [...(table.has('sound') ? ['sound'] : []), ...[...table.keys()].filter((k) => k !== 'sound').sort()]
    for (const row of rows) {
      const v = table.get(row)
      console.log(`| ${row} | ${v.fully} | ${v.partly} | ${v.not} | ${v.unanswered} |`)
    }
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
const p = (x) => (x < 0.001 ? 'below 0.001' : x.toFixed(3))
for (let i = 1; i < runs.length; i += 1) {
  const c = compare(cases, runs[0].answers, runs[i].answers)
  const kappa = c.kappa === null ? 'undefined, both made one decision only' : c.kappa.toFixed(3)
  console.log(`\nA = ${runs[0].path}\nB = ${runs[i].path}`)
  if (c.n === 0) {
    console.log('The two runs have no answered case in common.')
    continue
  }
  console.log(`Same decision in ${c.same} of ${c.n} (${percent(c.same / c.n)}), Cohen's kappa ${kappa}`)
  console.log(`Faulty statements objected to only in A: ${c.faulty.onlyA}, only in B: ${c.faulty.onlyB}, exact McNemar p = ${p(c.faulty.p)}`)
  console.log(`Sound statements objected to only in A: ${c.sound.onlyA}, only in B: ${c.sound.onlyB}, exact McNemar p = ${p(c.sound.p)}`)
  for (const field of o.by) {
    console.log(`\nBy ${field}:\n\n| ${field} | Faulty only A | only B | p | Sound only A | only B | p |\n|---|---|---|---|---|---|---|`)
    for (const [value, part] of splitBy(cases, field)) {
      const d = compare(part, runs[0].answers, runs[i].answers)
      console.log(`| ${value} | ${d.faulty.onlyA} | ${d.faulty.onlyB} | ${p(d.faulty.p)} | ${d.sound.onlyA} | ${d.sound.onlyB} | ${p(d.sound.p)} |`)
    }
  }
}
