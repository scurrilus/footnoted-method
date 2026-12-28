import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ROOT, agreement, batches, instructions, interval, parseAnswer, problems, readJsonl, score, visible } from './lib.mjs'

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

test('interval and agreement', () => {
  const [low, high] = interval(13, 50)
  assert.ok(Math.abs(low - 0.1587) < 0.001 && Math.abs(high - 0.3955) < 0.001)
  const a = [{ id: 'a', verdict: 'partly' }]
  assert.deepEqual(agreement([{ id: 'a' }], a, [{ id: 'a', verdict: 'not' }]), { same: 1, n: 1 })
})
