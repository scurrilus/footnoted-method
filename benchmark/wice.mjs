// Fetches a sample of WiCE (Kamoi et al., 2023) and converts it to the format
// used here. The texts come from Wikipedia and archived websites and are not
// ours to redistribute, so the file stays local.
//
//   node benchmark/wice.mjs
import { writeFileSync } from 'node:fs'
import { ROOT, random } from './lib.mjs'

const URL_ = 'https://raw.githubusercontent.com/ryokamoi/wice/ddeb6c183665e2a20c5f03c5aa07f03888b9870f/data/entailment_retrieval/claim/test.jsonl'
const PER_LABEL = 50
const MAX_CHARS = 6000

const response = await fetch(URL_)
if (!response.ok) throw new Error(`WiCE: HTTP ${response.status}`)
const rows = (await response.text()).split('\n').filter(Boolean).map((line) => JSON.parse(line))

const next = random(20261225)
const out = []
for (const label of ['supported', 'partially_supported', 'not_supported']) {
  const fitting = rows.filter((r) => r.label === label && r.evidence.join(' ').length <= MAX_CHARS)
  const chosen = fitting.map((r) => [next(), r]).sort((a, b) => a[0] - b[0]).slice(0, PER_LABEL)
  console.log(`${label}: ${chosen.length} of ${fitting.length} that fit, ${rows.filter((r) => r.label === label).length} in total`)
  for (const [, r] of chosen) {
    out.push({
      id: r.meta.id,
      title: r.meta.claim_title,
      context: '',
      passage: r.evidence.join(' '),
      statement: r.claim,
      supported: label === 'supported',
      kind: label === 'supported' ? 'none' : label,
    })
  }
}
out.sort((a, b) => (a.id < b.id ? -1 : 1))
writeFileSync(`${ROOT}/benchmark/cases/wice.local.jsonl`, `${out.map((c) => JSON.stringify(c)).join('\n')}\n`)
