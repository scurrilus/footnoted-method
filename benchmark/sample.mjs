// Draws the sample that people annotate. The manifest holds only ids, so it may
// be committed even when it names private cases.
//
//   node benchmark/sample.mjs --out benchmark/annotations/NAME.json \
//     --from benchmark/cases/open.jsonl:30 \
//     --from benchmark/cases/wice.local.jsonl:30:objected-sound=benchmark/results/0.1-wice-1.json \
//     [--seed 1]
//
// Each --from is FILE:COUNT[:FILTER]. Filters: all (default), supported, errors,
// origin=NAME (for example origin=planted), objected-sound=RESULT.json (sound by the solution, objected to by that run),
// objected-sound-only=A.json,B.json (sound by the solution, objected to by run A and accepted by run B).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative } from 'node:path'
import { parseArgs } from 'node:util'
import { draw, selectCases } from './annotate-lib.mjs'
import { ROOT, fingerprint, readJsonl } from './lib.mjs'

const { values: o } = parseArgs({
  options: { from: { type: 'string', multiple: true }, out: { type: 'string' }, seed: { type: 'string', default: '1' } },
})
if (!o.out || !o.from?.length) {
  console.error('--out and at least one --from FILE:COUNT[:FILTER] are required')
  process.exit(2)
}
if (existsSync(o.out)) {
  console.error(`${o.out} exists. A sample is never drawn again under the same name.`)
  process.exit(2)
}
const seed = Number(o.seed)
const taken = new Set()
const strata = o.from.map((spec, i) => {
  const [file, count, ...rest] = spec.split(':')
  const filter = rest.join(':') || 'all'
  const path = isAbsolute(file) ? file : join(ROOT, file)
  const pool = selectCases(readJsonl(path), filter).filter((c) => !taken.has(c.id))
  const picked = draw(pool, Number(count), seed + i)
  if (picked.length < Number(count)) console.error(`${file}: only ${picked.length} of ${count} cases available with filter ${filter}`)
  for (const c of picked) taken.add(c.id)
  return {
    file: relative(ROOT, path),
    filter,
    fingerprint: fingerprint(readFileSync(path, 'utf8')),
    count: picked.length,
    errors_by_solution: picked.filter((c) => c.supported === false).length,
    ids: picked.map((c) => c.id),
  }
})
mkdirSync(dirname(o.out), { recursive: true })
writeFileSync(o.out, `${JSON.stringify({ created: new Date().toISOString().slice(0, 10), seed, strata }, null, 1)}\n`)
console.log(`${strata.reduce((n, s) => n + s.count, 0)} cases from ${strata.length} files in ${o.out}`)
