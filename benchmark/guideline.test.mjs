import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ROOT, readJsonl } from './lib.mjs'

const examples = (file) =>
  [...readFileSync(`${ROOT}/benchmark/${file}`, 'utf8').matchAll(/^\*\*(G-\d+)\*\* `(fully|partly|not)`(?:\. Case: (P-[0-9a-f]+))?/gm)].map(
    ([, id, verdict, caseId]) => ({ id, verdict, caseId }),
  )

test('every example of the guideline that names a case agrees with its solution', () => {
  const cases = new Map(readJsonl(`${ROOT}/benchmark/cases/open.jsonl`).map((c) => [c.id, c]))
  const list = examples('guideline.md')
  assert.ok(list.length >= 20)
  assert.equal(new Set(list.map((e) => e.id)).size, list.length, 'ids are unique')
  for (const e of list.filter((x) => x.caseId)) {
    assert.ok(cases.has(e.caseId), `${e.id}: ${e.caseId} is not an open case`)
    assert.equal(e.verdict === 'fully', cases.get(e.caseId).supported, `${e.id}: verdict and solution of ${e.caseId} differ`)
  }
})

test('the German guideline has the same examples and verdicts', () => {
  assert.deepEqual(examples('guideline.de.md'), examples('guideline.md'))
})
