import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FORM, alphaNominal, buildPackages, majority, packageOrder, parseSubmission, usable } from './crowd-lib.mjs'

const ids = (n, p) => Array.from({ length: n }, (_, i) => `${p}${i}`)

test('every case gets its votes, never twice in a package, and the same seed gives the same packages', () => {
  const cases = ids(55, 'c')
  const packages = buildPackages(cases, ids(70, 'k'), { votes: 3, size: 8, controlSize: 4, seed: 1 })
  assert.equal(packages.length, 21)
  for (const p of packages) {
    assert.equal(p.cases.length, 8)
    assert.equal(new Set(p.cases).size, 8)
    assert.equal(new Set(p.controls).size, 4)
  }
  const count = new Map()
  for (const p of packages) for (const id of p.cases) count.set(id, (count.get(id) ?? 0) + 1)
  assert.ok(cases.every((id) => count.get(id) >= 3 && count.get(id) <= 4))
  assert.deepEqual(buildPackages(cases, ids(70, 'k'), { seed: 1 }), packages)
  assert.deepEqual(packageOrder(packages[0]), packageOrder(packages[0]))
  assert.deepEqual(new Set(packageOrder(packages[0])), new Set([...packages[0].cases, ...packages[0].controls]))
})

test('a submission counts only if every case of its package is answered', () => {
  const manifest = { name: 'test-crowd', packages: [{ id: 'P01', cases: ['a', 'b'], controls: ['k'] }] }
  const body = (answers, extra = {}) => `Thanks!\n\n\`\`\`json\n${JSON.stringify({ form: FORM, sample: 'test-crowd', package: 'P01', answers, ...extra })}\n\`\`\`\n`
  const all = [{ id: 'a', v: 'fully', s: 20 }, { id: 'b', v: 'partly', u: true, r: 'year', s: 30 }, { id: 'k', v: 'not', s: 25 }]
  const s = parseSubmission(body(all), manifest)
  assert.equal(s.package, 'P01')
  assert.deepEqual(s.answers.map((a) => [a.id, a.verdict, a.unsure, a.control]), [['a', 'fully', false, false], ['b', 'partly', true, false], ['k', 'not', false, true]])
  assert.match(parseSubmission(body(all.slice(0, 2)), manifest).error, /not every case/)
  assert.match(parseSubmission(body([...all.slice(0, 2), { id: 'k', v: 'maybe' }]), manifest).error, /not every case/)
  assert.match(parseSubmission(body(all, { package: 'P99' }), manifest).error, /unknown package/)
  assert.match(parseSubmission('no block', manifest).error, /no JSON/)
})

test('agreement, majority and which submissions count', () => {
  assert.equal(alphaNominal([['a', 'a'], ['b', 'b'], ['a', 'a']]), 1)
  assert.ok(alphaNominal([['a', 'b'], ['b', 'a'], ['a', 'b']]) < 0)
  // A textbook case: 4 units, values agree except one.
  assert.ok(Math.abs(alphaNominal([['x', 'x'], ['y', 'y'], ['x', 'x'], ['x', 'y']]) - 0.533) < 0.01)
  assert.equal(alphaNominal([['a']]), null)
  assert.equal(majority(['o', 'o', 'a']), 'o')
  assert.equal(majority(['o', 'a']), null)
  const fast = { author: 'x', created: '2027-01-03', answers: [{ seconds: 2 }, { seconds: 3 }, { seconds: 2 }] }
  const out = usable([
    { author: 'a', created: '2027-01-02', answers: [{ seconds: 30 }] },
    { author: 'a', created: '2027-01-01', answers: [{ seconds: 40 }] },
    fast,
  ])
  assert.deepEqual(out.map((s) => [s.author, s.created, s.excluded ?? 'kept']), [
    ['a', '2027-01-01', 'kept'],
    ['a', '2027-01-02', 'a later submission of the same account'],
    ['x', '2027-01-03', 'median time per case under 5 seconds'],
  ])
})
