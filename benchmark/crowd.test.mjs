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

test('the form builds the issue again from checked answers and names the browser, not the account', async () => {
  const { formIssue, submitter } = await import('./crowd-lib.mjs')
  const manifest = { name: 'test-crowd', packages: [{ id: 'P01', cases: ['a', 'b'], controls: ['k'] }] }
  const answers = [{ id: 'a', v: 'fully', s: 20 }, { id: 'b', v: 'partly', r: 'see ```json {"x":1}``` @someone', s: 30, extra: 'dropped' }, { id: 'k', v: 'not', s: 99999 }]
  const out = formIssue({ package: 'P01', participant: 'abcd1234-ef', answers }, manifest)
  assert.equal(out.title, '[test-crowd] package P01')
  assert.ok(!out.body.slice(out.body.indexOf('```json') + 7, out.body.lastIndexOf('```')).includes('`'), 'no backtick inside the block')
  const s = parseSubmission(out.body, manifest)
  assert.deepEqual(s.answers.map((a) => [a.id, a.verdict, a.seconds]), [['a', 'fully', 20], ['b', 'partly', 30], ['k', 'not', 3600]])
  assert.equal(submitter(out.body, 'footnoted-bot'), 'form:abcd1234-ef')
  assert.equal(submitter('```json\n{"form":"crowd-1"}\n```', 'alice'), 'alice')
  assert.match(formIssue({ package: 'P01', participant: 'x', answers }, manifest).error, /participant/)
  assert.match(formIssue({ package: 'P01', participant: 'abcd1234-ef', answers: answers.slice(0, 2) }, manifest).error, /not every case/)
})

test('leaked wiki markup is cut from the context the crowd sees', async () => {
  const { cleanContext } = await import('./crowd-lib.mjs')
  assert.equal(cleanContext('The dam failed in 1928.'), 'The dam failed in 1928.')
  assert.equal(cleanContext(`322.</ref>"}},"i":0}}]}'/> On proceeding to the spot, I found that nearly all the deaths had taken place nearby.`), 'On proceeding to the spot, I found that nearly all the deaths had taken place nearby.')
  assert.equal(cleanContext('"suspected_cases":{"wt":"500 million (estimated){{sfn|Taubenberger}}"},"deaths":{"wt":"25-50'), '')
})

test('a rebuilt context covers the same span of the page as the old one', async () => {
  const { sameSpan } = await import('./crowd-lib.mjs')
  const old = 'January 1918{{efn|The virus may have been circulating in Europe since late 1915.<ref name=\\"npr\\"/>}}"},"date":{"wt":"February 1918"},"deaths":{"wt":"25-50 million (generally accepted),'
  const fresh = 'Spanish flu Soldiers in a hospital ward. Index case Kansas January 1918[a] Date February 1918 Deaths 25-50 million (generally accepted),'
  assert.equal(sameSpan(old, fresh), 'January 1918[a] Date February 1918 Deaths 25-50 million (generally accepted),')
  // A stray word of markup ("i") must not cut the clean text short.
  const snowOld = `322.</ref>"}},"i":0}}]}'/> On proceeding to the spot, I found that nearly all the deaths`
  assert.equal(sameSpan(snowOld, 'regarded as the founding event. Snow wrote: On proceeding to the spot, I found that nearly all the deaths'), 'On proceeding to the spot, I found that nearly all the deaths')
  assert.equal(sameSpan('no words in common here', fresh), fresh)
})
