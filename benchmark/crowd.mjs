// The crowd annotation: people judge short packages of cases on the website and
// send their verdicts back as a GitHub issue. See benchmark/annotations/README.md.
//
//   node benchmark/crowd.mjs packages --sample S.json --controls C.json --out NAME.json [--votes 3] [--size 8] [--control-size 4] [--seed 1]
//   node benchmark/crowd.mjs import --manifest NAME.json [--repo owner/name]   reads the issues with gh, writes NAME.jsonl
//   node benchmark/crowd.mjs analyze --manifest NAME.json [--result R.json ...]
//   node benchmark/crowd.mjs contexts --manifest NAME.json --out NAME-contexts.json
//     rebuilds the contexts that leaked wiki markup from the live pages
//
// Controls are cases of the control sample that have a solution. The packages
// are drawn once and never again under the same name.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { loadSample } from './annotate-lib.mjs'
import { fetchPage } from '../tool/fetch.mjs'
import { contextBefore, findQuote } from '../tool/quote.mjs'
import { alphaNominal, buildPackages, cleanContext, majority, parseSubmission, sameSpan, submitter, usable } from './crowd-lib.mjs'
import { interval, readJsonl } from './lib.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    sample: { type: 'string' },
    controls: { type: 'string' },
    out: { type: 'string' },
    manifest: { type: 'string' },
    repo: { type: 'string', default: 'scurrilus/footnoted-method' },
    result: { type: 'string', multiple: true, default: [] },
    votes: { type: 'string', default: '3' },
    size: { type: 'string', default: '8' },
    'control-size': { type: 'string', default: '4' },
    seed: { type: 'string', default: '1' },
    'min-seconds': { type: 'string', default: '5' },
  },
})
const fail = (m) => {
  console.error(m)
  process.exit(2)
}
const step = positionals[0]

if (step === 'packages') {
  if (!o.sample || !o.controls || !o.out) fail('packages needs --sample, --controls and --out')
  if (existsSync(o.out)) fail(`${o.out} exists. Packages are never drawn again under the same name.`)
  const cases = loadSample(JSON.parse(readFileSync(o.sample, 'utf8'))).map((c) => c.id)
  // Controls: forge cases with a solution, not borderline, not in the sample itself.
  const controls = loadSample(JSON.parse(readFileSync(o.controls, 'utf8')))
    .filter((c) => /natural-[a-z]+-1\.jsonl$/.test(c.set) && typeof c.supported === 'boolean' && !cases.includes(c.id))
    .map((c) => c.id)
  const packages = buildPackages(cases, controls, { votes: Number(o.votes), size: Number(o.size), controlSize: Number(o['control-size']), seed: Number(o.seed) })
  const name = o.out.replace(/^.*\//, '').replace(/\.json$/, '')
  writeFileSync(o.out, `${JSON.stringify({ name, created: new Date().toISOString().slice(0, 10), seed: Number(o.seed), sample: o.sample, controls: o.controls, votes: Number(o.votes), packages }, null, 1)}\n`)
  console.log(`${packages.length} packages of ${packages[0].cases.length} cases and ${packages[0].controls.length} controls in ${o.out}`)
} else if (step === 'import') {
  if (!o.manifest) fail('import needs --manifest')
  const manifest = JSON.parse(readFileSync(o.manifest, 'utf8'))
  const raw = execFileSync('gh', ['issue', 'list', '--repo', o.repo, '--state', 'all', '--limit', '1000', '--search', `"[${manifest.name}]" in:title`, '--json', 'number,author,body,createdAt'], { encoding: 'utf8' })
  const rows = []
  let rejected = 0
  for (const issue of JSON.parse(raw)) {
    const s = parseSubmission(issue.body, manifest)
    if (s.error) {
      rejected += 1
      console.error(`#${issue.number}: ${s.error}`)
      continue
    }
    for (const a of s.answers) rows.push({ issue: issue.number, author: submitter(issue.body, issue.author?.login), created: issue.createdAt, package: s.package, ...a })
  }
  const out = o.manifest.replace(/\.json$/, '.jsonl')
  writeFileSync(out, rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''))
  console.log(`${new Set(rows.map((r) => r.issue)).size} submissions read, ${rejected} rejected, written to ${out}`)
} else if (step === 'analyze') {
  if (!o.manifest) fail('analyze needs --manifest')
  const manifest = JSON.parse(readFileSync(o.manifest, 'utf8'))
  const rows = readJsonl(o.manifest.replace(/\.json$/, '.jsonl'))
  const byIssue = new Map()
  for (const r of rows) byIssue.set(r.issue, { author: r.author, created: r.created, answers: [...(byIssue.get(r.issue)?.answers ?? []), r] })
  const subs = usable([...byIssue.values()], { minSeconds: Number(o['min-seconds']) })
  for (const s of subs.filter((x) => x.excluded)) console.log(`excluded: ${s.author}, ${s.excluded}`)
  const kept = subs.filter((s) => !s.excluded).flatMap((s) => s.answers)
  const cases = new Map([...loadSample(JSON.parse(readFileSync(manifest.sample, 'utf8'))), ...loadSample(JSON.parse(readFileSync(manifest.controls, 'utf8')))].map((c) => [c.id, c]))
  const pct = (h, n) => (n ? `${h} of ${n} (${((100 * h) / n).toFixed(1)} %, ${interval(h, n).map((x) => (100 * x).toFixed(1)).join(' to ')})` : '-')
  for (const control of [false, true]) {
    const part = kept.filter((a) => a.control === control)
    const ids = [...new Set(part.map((a) => a.id))]
    const votes = ids.map((id) => part.filter((a) => a.id === id))
    const objected = (v) => (v === 'fully' ? 'accepted' : 'objected')
    console.log(`\n${control ? 'Controls' : 'Sample'}: ${ids.length} cases, ${part.length} verdicts from ${subs.filter((s) => !s.excluded).length} people`)
    console.log(`Krippendorff's alpha, fully / partly / not: ${alphaNominal(votes.map((v) => v.map((a) => a.verdict)))?.toFixed(3) ?? 'undefined'}`)
    console.log(`Krippendorff's alpha, accepted / objected: ${alphaNominal(votes.map((v) => v.map((a) => objected(a.verdict))))?.toFixed(3) ?? 'undefined'}`)
    const maj = ids.map((id, i) => ({ id, m: votes[i].length >= 3 ? majority(votes[i].map((a) => objected(a.verdict))) : null }))
    const decided = maj.filter((x) => x.m)
    console.log(`Cases with at least 3 votes and a majority: ${decided.length}; of them the crowd objected to ${pct(decided.filter((x) => x.m === 'objected').length, decided.length)}`)
    const agree = decided.filter((x) => typeof cases.get(x.id)?.supported === 'boolean')
    console.log(`Majority agrees with the panel's solution: ${pct(agree.filter((x) => (x.m === 'accepted') === cases.get(x.id).supported).length, agree.length)}`)
    for (const path of o.result) {
      const r = JSON.parse(readFileSync(path, 'utf8'))
      const v = new Map(r.answers.map((a) => [a.id, a.verdict === 'fully' ? 'accepted' : 'objected']))
      const both = decided.filter((x) => v.has(x.id))
      console.log(`Majority agrees with ${r.model}${r.rules === false ? ', without rules' : ''} (${path.replace(/^.*\//, '')}): ${pct(both.filter((x) => v.get(x.id) === x.m).length, both.length)}`)
    }
  }
} else if (step === 'contexts') {
  // The crowd must see what the readers saw, without the leaked markup. The page
  // is fetched again and the context rebuilt only where the passage is still there.
  if (!o.manifest || !o.out) fail('contexts needs --manifest and --out')
  if (existsSync(o.out)) fail(`${o.out} exists. It is never written again under the same name.`)
  const manifest = JSON.parse(readFileSync(o.manifest, 'utf8'))
  const ids = new Set(manifest.packages.flatMap((p) => [...p.cases, ...p.controls]))
  const cases = [...loadSample(JSON.parse(readFileSync(manifest.sample, 'utf8'))), ...loadSample(JSON.parse(readFileSync(manifest.controls, 'utf8')))]
    .filter((c, i, all) => ids.has(c.id) && all.findIndex((x) => x.id === c.id) === i && cleanContext(c.context) !== (c.context ?? ''))
  const robots = new Map()
  const contexts = {}
  for (const c of cases) {
    const page = await fetchPage(c.url, { robots })
    if (page.text === undefined || findQuote(c.passage, page.text) < 0) {
      console.error(`${c.id}: ${page.text === undefined ? 'the page could not be fetched' : 'the passage is no longer on the page'}; the cleaned context is used`)
      continue
    }
    // The same span of the page as the old context, not a window reaching further back.
    contexts[c.id] = { context: sameSpan(c.context, contextBefore(c.passage, page.text)), url: c.url, fetched: page.date }
  }
  writeFileSync(o.out, `${JSON.stringify({ created: new Date().toISOString().slice(0, 10), manifest: o.manifest, contexts }, null, 1)}\n`)
  console.log(`${Object.keys(contexts).length} of ${cases.length} affected contexts rebuilt, written to ${o.out}`)
} else {
  console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 12).join('\n'))
  process.exit(2)
}
