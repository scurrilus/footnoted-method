import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ROOT,
  batches,
  compare,
  instructions,
  interval,
  mcnemar,
  pairs,
  parseAnswer,
  problems,
  readJsonl,
  score,
  splitBy,
  verdicts,
  visible,
  withMeta,
} from './lib.mjs'

const cases = readJsonl(`${ROOT}/benchmark/cases/open.jsonl`)

test('cases are complete, unique and large enough', () => {
  assert.equal(new Set(cases.map((c) => c.id)).size, cases.length)
  for (const c of cases) {
    assert.ok(c.passage && c.statement && c.kind, c.id)
    assert.equal(c.supported, c.kind === 'none', c.id)
  }
  const mechanical = ['none', 'year', 'number', 'magnitude', 'swapped-evidence']
  assert.ok(cases.filter((c) => c.supported).length >= 200)
  assert.ok(cases.filter((c) => !mechanical.includes(c.kind)).length >= 200)
})

test('the reader does not see the solution', () => {
  const seen = Object.keys(visible({ ...cases[0], title: 'x' }))
  assert.deepEqual(seen, ['id', 'source', 'context', 'passage', 'statement'])
})

test('cases of one pair never share a batch', () => {
  const all = batches(cases, 20, 1)
  assert.equal(all.flat().length, cases.length)
  for (const b of all) assert.equal(new Set(b.map((c) => c.pair)).size, b.length)
  assert.notDeepEqual(all[0], batches(cases, 20, 2)[0])
})

test('the instructions contain the rules', () => {
  const text = instructions()
  assert.ok(!text.includes('{{'))
  for (const id of ['FM-03', 'FM-04', 'FM-07']) assert.ok(text.includes(`### ${id}`))
  const plain = instructions({ rules: false })
  assert.ok(!plain.includes('{{') && !plain.includes('FM-') && plain.includes('## Task'))
})

test('malformed answers count as missing', () => {
  const ids = ['a', 'b', 'c']
  const text = 'Here: [{"id":"a","verdict":"fully"},{"id":"b","verdict":"maybe"},{"id":"x","verdict":"not"}]'
  assert.deepEqual(parseAnswer(text, ids).missing, ['b', 'c'])
  assert.deepEqual(parseAnswer('no list', ids).missing, ids)
})

test('score separates found errors, false alarms and unanswered cases', () => {
  const set = [
    { id: 'a', supported: true, kind: 'none' },
    { id: 'b', supported: false, kind: 'scope' },
    { id: 'c', supported: false, kind: 'year' },
    { id: 'd', supported: false, kind: 'year' },
  ]
  const { groups, unanswered } = score(set, [
    { id: 'a', verdict: 'partly' },
    { id: 'b', verdict: 'fully' },
    { id: 'c', verdict: 'not' },
  ])
  assert.deepEqual(groups.get('P2'), { hits: 1, n: 1 })
  assert.deepEqual(groups.get('P1 more than the source'), { hits: 0, n: 1 })
  assert.deepEqual(groups.get('P1 mechanical'), { hits: 1, n: 1 })
  assert.equal(unanswered, 1)
})

test('extra fields join by id and cannot change the solution', () => {
  const set = [
    { id: 'a', supported: true, origin: 'natural' },
    { id: 'b', supported: false, origin: 'planted' },
    { id: 'c', supported: false },
  ]
  const joined = withMeta(set, [{ id: 'a', writer: 'x', supported: false }, { id: 'b', writer: 'y' }])
  assert.deepEqual(joined.map((c) => [c.writer, c.supported]), [['x', true], ['y', false], [undefined, false]])
  const parts = splitBy(joined, 'origin')
  assert.deepEqual([...parts.keys()], ['(none)', 'natural', 'planted'])
  assert.deepEqual(parts.get('planted').map((c) => c.id), ['b'])
})

test('a run with many unanswered cases or only failed calls is rejected', () => {
  const run = { asked: 100, unanswered: 2, calls: 5, failedCalls: 1, maxUnanswered: 0.02 }
  assert.deepEqual(problems(run), [])
  assert.equal(problems({ ...run, unanswered: 3 }).length, 1)
  assert.deepEqual(problems({ ...run, unanswered: 100, failedCalls: 5 }), [
    '100 of 100 cases unanswered, more than 2 %',
    'all 5 calls of the command failed',
  ])
  assert.deepEqual(problems({ ...run, asked: 0, unanswered: 0 }), ['no case was asked'])
})

test('interval', () => {
  const [low, high] = interval(13, 50)
  assert.ok(Math.abs(low - 0.1587) < 0.001 && Math.abs(high - 0.3955) < 0.001)
})

test('a pair counts only if the sound statement is accepted and every faulty one objected to', () => {
  const set = [
    { id: 's1', pair: 1, supported: true },
    { id: 'f1', pair: 1, supported: false },
    { id: 'm1', pair: 1, supported: false },
    { id: 's2', pair: 2, supported: true },
    { id: 'f2', pair: 2, supported: false },
    { id: 's3', pair: 3, supported: true },
    { id: 'f3', pair: 3, supported: false },
  ]
  const v = (id, verdict) => ({ id, verdict })
  const answers = [v('s1', 'fully'), v('f1', 'partly'), v('m1', 'not'), v('s2', 'not'), v('f2', 'not'), v('s3', 'fully')]
  assert.deepEqual(pairs(set, answers), { hits: 1, n: 2 })
  const everything = set.map((c) => v(c.id, 'not'))
  assert.deepEqual(pairs(set, everything), { hits: 0, n: 3 })
  assert.deepEqual(pairs([{ id: 'w', supported: true }], [v('w', 'fully')]), { hits: 0, n: 0 })
})

test('exact McNemar test matches the values in the README', () => {
  assert.ok(Math.abs(mcnemar(6, 0) - 0.031) < 0.001)
  assert.ok(Math.abs(mcnemar(0, 9) - 0.004) < 0.001)
  assert.ok(Math.abs(mcnemar(8, 0) - 0.008) < 0.001)
  assert.equal(mcnemar(1, 1), 1)
  assert.equal(mcnemar(0, 0), 1)
  assert.ok(mcnemar(700, 600) > 0 && mcnemar(700, 600) < 0.01)
})

test('compare counts one-sided objections and kappa', () => {
  const set = [
    { id: 'a', supported: false },
    { id: 'b', supported: false },
    { id: 'c', supported: true },
    { id: 'd', supported: true },
  ]
  const run = (...verdicts) => verdicts.map((verdict, i) => ({ id: 'abcd'[i], verdict }))
  const c = compare(set, run('not', 'not', 'fully', 'fully'), run('not', 'fully', 'partly', 'fully'))
  assert.equal(c.same, 2)
  assert.deepEqual([c.faulty.onlyA, c.faulty.onlyB, c.sound.onlyA, c.sound.onlyB], [1, 0, 0, 1])
  assert.equal(c.kappa, 0)
  const same = run('not', 'not', 'not', 'not')
  assert.equal(compare(set, same, same).kappa, null)
  assert.equal(compare(set, run('not', 'not', 'fully', 'fully'), run('partly', 'not', 'fully', 'fully')).kappa, 1)
})

test('verdicts are tabulated by kind', () => {
  const set = [
    { id: 'a', supported: true, kind: 'none' },
    { id: 'b', supported: false, kind: 'scope' },
    { id: 'c', supported: false, kind: 'scope' },
  ]
  const table = verdicts(set, [{ id: 'a', verdict: 'fully' }, { id: 'b', verdict: 'partly' }])
  assert.deepEqual(table.get('sound'), { fully: 1, partly: 0, not: 0, unanswered: 0 })
  assert.deepEqual(table.get('scope'), { fully: 0, partly: 1, not: 0, unanswered: 1 })
})
