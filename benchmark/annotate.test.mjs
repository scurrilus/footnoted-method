import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { againstGold, draw, gold, kappa, latest, parseCsv, selectCases, toCsv } from './annotate-lib.mjs'
import { readJsonl } from './lib.mjs'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))

test('CSV survives quotes, separators, line breaks and a spreadsheet program', () => {
  const rows = [{ id: 'a', text: 'He said "no"; then\nleft.', verdict: '' }, { id: 'b', text: 'plain', verdict: 'fully' }]
  const csv = toCsv(rows, ['id', 'text', 'verdict'])
  assert.ok(csv.startsWith('﻿'))
  assert.deepEqual(parseCsv(csv), rows)
  assert.deepEqual(parseCsv('id,verdict\r\nx,partly\r\n'), [{ id: 'x', verdict: 'partly' }])
})

test('kappa, the people\'s verdict and the comparison with it', () => {
  assert.equal(kappa([[true, true], [false, false]]), 1)
  assert.equal(kappa([[true, false], [false, true]]), -1)
  assert.equal(kappa([[true, true], [true, true]]), null)
  const v = (verdict) => ({ verdict })
  const A = new Map([['1', v('fully')], ['2', v('partly')], ['3', v('fully')], ['4', v('not')]])
  const B = new Map([['1', v('fully')], ['2', v('not')], ['3', v('partly')], ['4', v('not')]])
  const { gold: G, open } = gold(A, B)
  assert.deepEqual(open, ['3'])
  assert.deepEqual([...G.keys()], ['1', '2', '4'])
  const withC = gold(A, B, new Map([['3', v('fully')]])).gold
  assert.deepEqual(withC.get('3'), { objected: false, by: 'adjudication' })
  const r = againstGold(withC, new Map([['1', 'partly'], ['2', 'partly'], ['3', 'fully'], ['4', 'fully']]))
  assert.deepEqual([r.p1, r.p2, r.n], [{ hits: 1, n: 2 }, { hits: 1, n: 2 }, 4])
  assert.equal(latest([{ id: 'x', verdict: 'fully' }, { id: 'x', verdict: 'not' }, { id: 'x', verdict: 'bad' }]).get('x').verdict, 'not')
})

test('objected-sound-only keeps sound cases that only the first run objected to', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fm-only-'))
  const run = (name, verdicts) => {
    const path = join(dir, name)
    writeFileSync(path, JSON.stringify({ answers: Object.entries(verdicts).map(([id, verdict]) => ({ id, verdict })) }))
    return path
  }
  const a = run('a.json', { s1: 'partly', s2: 'not', s3: 'fully', e1: 'not' })
  const b = run('b.json', { s1: 'fully', s2: 'partly', s3: 'fully', e1: 'fully' })
  const set = [
    { id: 's1', supported: true },
    { id: 's2', supported: true },
    { id: 's3', supported: true },
    { id: 'e1', supported: false },
  ]
  assert.deepEqual(selectCases(set, `objected-sound-only=${a},${b}`).map((c) => c.id), ['s1'])
})

test('a sample is drawn the same way every time', () => {
  const cases = readJsonl(here('./cases/open.jsonl'))
  const errors = selectCases(cases, 'errors')
  assert.ok(errors.every((c) => !c.supported))
  assert.deepEqual(draw(errors, 5, 3).map((c) => c.id), draw(errors, 5, 3).map((c) => c.id))
  assert.notDeepEqual(draw(errors, 5, 3).map((c) => c.id), draw(errors, 5, 4).map((c) => c.id))
  assert.deepEqual(selectCases([{ id: 'a', origin: 'planted' }, { id: 'b', origin: 'natural' }], 'origin=planted').map((c) => c.id), ['a'])
})

test('sample, annotation by table and in the browser, adjudication and comparison work together', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fm-annotate-'))
  const casesFile = join(dir, 'cases.jsonl')
  const cases = Array.from({ length: 6 }, (_, i) => ({ id: `c${i}`, title: 'T', context: '', passage: `p${i}`, statement: `s${i}`, supported: i % 2 === 0, kind: i % 2 ? 'scope' : 'none' }))
  writeFileSync(casesFile, cases.map((c) => JSON.stringify(c)).join('\n') + '\n')
  const sample = join(dir, 'pilot-sample.json')
  execFileSync('node', [here('./sample.mjs'), '--out', sample, '--from', `${casesFile}:6`])
  const run = (...args) => execFileSync('node', [here('./annotate.mjs'), '--sample', sample, ...args], { encoding: 'utf8' })

  assert.throws(() => run('--export-csv', join(dir, 'out.csv')), /local\.csv/)
  const exported = join(dir, 'AB.local.csv')
  run('--export-csv', exported)
  const fill = (verdictOf) => {
    const rows = parseCsv(readFileSync(exported, 'utf8')).map((r) => ({ ...r, verdict: verdictOf(r.id) }))
    const path = join(dir, `filled-${Math.random()}.local.csv`)
    writeFileSync(path, toCsv(rows, Object.keys(rows[0])))
    return path
  }
  // AB agrees with every solution; CD differs on c0 and c1.
  const truth = (id) => (Number(id.slice(1)) % 2 === 0 ? 'fully' : 'partly')
  run('--annotator', 'AB', '--import-csv', fill(truth))
  run('--annotator', 'CD', '--import-csv', fill((id) => (id === 'c0' ? 'not' : id === 'c1' ? 'fully' : truth(id))))

  // The adjudicator sees only the two disagreements, in the browser.
  const server = spawn('node', [here('./annotate.mjs'), '--sample', sample, '--annotator', 'EF', '--adjudicate', 'AB,CD', '--port', '0'])
  const port = await new Promise((resolve) => server.stdout.on('data', (d) => {
    const m = /localhost:(\d+)/.exec(String(d))
    if (m) resolve(m[1])
  }))
  const json = { 'content-type': 'application/json' }
  try {
    const state = await (await fetch(`http://127.0.0.1:${port}/api/case`)).json()
    assert.equal(state.total, 2)
    assert.equal(state.case.supported, undefined, 'the solution stays hidden')
    assert.equal(state.others.length, 2)
    for (const id of ['c0', 'c1']) {
      const verdict = id === 'c0' ? 'fully' : 'partly'
      const res = await fetch(`http://127.0.0.1:${port}/api/answer`, { method: 'POST', headers: json, body: JSON.stringify({ id, verdict }) })
      assert.equal(res.status, 200)
    }
    const bad = await fetch(`http://127.0.0.1:${port}/api/answer`, { method: 'POST', headers: json, body: JSON.stringify({ id: 'c2', verdict: 'fully' }) })
    assert.equal(bad.status, 400, 'a case outside the disagreements is refused')
    const plain = await fetch(`http://127.0.0.1:${port}/api/answer`, { method: 'POST', body: JSON.stringify({ id: 'c0', verdict: 'not' }) })
    assert.equal(plain.status, 415, 'a request another site could send without asking is refused')
    const foreign = await fetch(`http://127.0.0.1:${port}/api/case`, { headers: { origin: 'https://evil.example' } })
    assert.equal(foreign.status, 403, 'another site may not read the cases')
  } finally {
    server.kill()
  }

  const report = execFileSync('node', [here('./agreement.mjs'), '--sample', sample, '--a', 'AB', '--b', 'CD', '--adjudication', 'EF', '--gold-out', join(dir, 'gold.jsonl')], { encoding: 'utf8' })
  assert.match(report, /Same decision \(objection or not\): 4 of 6/)
  assert.match(report, /People's verdict: 6 cases \(2 by adjudication\), 0 disagreements still open/)
  assert.match(report, /\| 6 \| 0 \| 0\.0 %/)
  assert.equal(readJsonl(join(dir, 'gold.jsonl')).length, 6)
})
