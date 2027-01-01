// Builds the data of the crowd page from the repository, at build time. Only what
// a reader may see goes in: no solution, no kind of error, no model verdict.
import { readFileSync } from 'node:fs'
import { cleanContext, packageOrder } from '../../benchmark/crowd-lib.mjs'
import { join } from 'node:path'

// Read at build time only, for prerendered pages; the server function never reads the repository.
const ROOT = join(/*turbopackIgnore: true*/ process.cwd(), '..')
const read = (path) => readFileSync(join(/*turbopackIgnore: true*/ ROOT, path), 'utf8')
const jsonl = (path) => read(path).trim().split('\n').map((l) => JSON.parse(l))

export const MANIFEST = 'benchmark/annotations/1.0-b-crowd.json'
// Contexts rebuilt from the live pages where wiki markup had leaked in (crowd.mjs contexts).
const REBUILT = 'benchmark/annotations/1.0-b-crowd-contexts-2.json'

export function crowdData() {
  const manifest = JSON.parse(read(MANIFEST))
  const rebuilt = JSON.parse(read(REBUILT)).contexts
  const wanted = new Set(manifest.packages.flatMap((p) => [...p.cases, ...p.controls]))
  const files = new Set()
  for (const sample of [manifest.sample, manifest.controls]) for (const s of JSON.parse(read(sample)).strata) files.add(s.file)
  const cases = {}
  for (const file of files) {
    // Only openly licensed forge files; the page never shows a local file.
    if (!/^benchmark\/cases\/natural-[a-z]+-1\.jsonl$/.test(file)) continue
    for (const c of jsonl(file)) {
      if (wanted.has(c.id)) cases[c.id] = { id: c.id, title: c.title, context: rebuilt[c.id]?.context ?? cleanContext(c.context), passage: c.passage, statement: c.statement, url: c.url, license: c.license, lang: c.lang }
    }
  }
  const missing = [...wanted].filter((id) => !cases[id])
  if (missing.length) throw new Error(`${MANIFEST}: cases not found in the public files: ${missing.join(', ')}`)
  // Only the mixed order goes to the page, so that it does not show which cases are controls.
  return { name: manifest.name, packages: manifest.packages.map((p) => ({ id: p.id, order: packageOrder(p) })), cases }
}
