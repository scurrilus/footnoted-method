import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { readJsonl } from '../lib.mjs'
import { applyRound, bootstrapDiff, criterion, finalSentences, startState, topicShares } from './lib.mjs'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))

test('a sentence is corrected at most twice and then removed', () => {
  let state = startState([
    { text: 'A.', source: 'W-1', quote: 'a' },
    { text: 'B.', source: 'W-1', quote: 'b' },
    { text: 'C.', source: 'W-1', quote: 'c' },
  ])
  let pending = ['s1', 's2', 's3']
  const objectToS1 = (pend, text) => pend.map((id) => (id === 's1' ? { id, verdict: 'partly', text } : { id, verdict: 'fully' }))
  ;({ state, pending } = applyRound(state, pending, [{ id: 's1', verdict: 'partly', text: 'A1.' }, { id: 's2', verdict: 'fully' }]))
  assert.deepEqual(pending, ['s1'])
  assert.equal(state[2].status, 'unchecked', 'a sentence without an answer is not treated as accepted')
  ;({ state, pending } = applyRound(state, pending, objectToS1(pending, 'A2.')))
  assert.equal(state[0].corrections, 2)
  ;({ state, pending } = applyRound(state, pending, objectToS1(pending, 'A3.')))
  assert.deepEqual(pending, [])
  assert.equal(state[0].status, 'removed')
  assert.deepEqual(finalSentences(state).map((s) => s.text), ['B.', 'C.'])
})

test('only the writer may change the quote', () => {
  const state = startState([{ text: 'A.', source: 'W-1', quote: 'a' }])
  const answer = [{ id: 's1', verdict: 'partly', text: 'A1.', source: 'W-2', quote: 'b' }]
  assert.equal(applyRound(state, ['s1'], answer).state[0].quote, 'a')
  const self = applyRound(state, ['s1'], answer, { canRequote: true }).state[0]
  assert.deepEqual([self.quote, self.source], ['b', 'W-2'])
})

test('shares per topic, the bootstrap and the criterion', () => {
  const verdicts = new Map([['a', 'fully'], ['b', 'partly'], ['c', 'fully'], ['d', 'not']])
  const { shares, unjudged, unjudgedTexts } = topicShares(
    [
      { topic: 'T1', sentences: ['a', 'b'], answered: true },
      { topic: 'T1', sentences: ['a'] },
      { topic: 'T2', sentences: ['c', 'd', 'x'], answered: false },
    ],
    verdicts,
  )
  assert.equal(unjudged, 1)
  assert.equal(unjudgedTexts, 1)
  assert.equal(shares.get('T1').answeredShare, 1, 'a text without a verdict does not count as unanswered')
  assert.equal(shares.get('T1').share, 1 / 3)
  assert.equal(shares.get('T2').answeredShare, 0)
  const a = new Map([['T1', 0.2], ['T2', 0.1], ['T3', 0.15]])
  const b = new Map([['T1', 0.1], ['T2', 0.05], ['T3', 0.05]])
  const d = bootstrapDiff(a, b, { samples: 2000, seed: 1 })
  assert.ok(Math.abs(d.diff + 0.0833) < 0.001)
  assert.ok(d.low <= d.diff && d.diff <= d.high && d.high < 0)
  assert.deepEqual(bootstrapDiff(a, b, { samples: 2000, seed: 1 }), d, 'the same seed gives the same interval')
  assert.equal(criterion(d, { diff: -0.06 }).met, false, 'too many questions lost')
  assert.equal(criterion(d, { diff: 0 }).met, true)
})

test('pilot 2 runs from texts to the score with stand-in models', () => {
  const work = mkdtempSync(join(tmpdir(), 'fm-pilot2-'))
  mkdirSync(join(work, 'pages'))
  const pages = []
  const texts = []
  for (const topic of ['T001', 'T002']) {
    const id = `W-${topic}`
    writeFileSync(join(work, 'pages', `${id}.txt`), `Intro. The dam is large. It floods in spring.`)
    pages.push({ id, topic, title: `Page ${topic}`, file: `pages/${id}.txt` })
    for (const writer of ['A', 'B']) {
      texts.push({
        id: `X-${topic}-${writer}`, topic, question: 'What about the dam?', writer, rules: false, lang: 'en',
        sentences: [
          { text: 'The dam is the largest.', source: id, quote: 'The dam is large.' },
          { text: 'It always floods.', source: id, quote: 'It floods in spring.' },
          { text: 'It floods in spring.', source: id, quote: 'It floods in spring.' },
        ],
      })
    }
  }
  writeFileSync(join(work, 'pages.jsonl'), pages.map((p) => JSON.stringify(p)).join('\n') + '\n')
  writeFileSync(join(work, 'texts.jsonl'), texts.map((t) => JSON.stringify(t)).join('\n') + '\n')
  const fake = `node ${here('./fixtures/fake-model.mjs')}`
  const run = (...args) => execFileSync('node', [here('./pilot2.mjs'), ...args, '--work', work], { encoding: 'utf8' })
  const broken = `node -e "console.log('no json here')"`
  assert.throws(() => run('check', '--arm', 'F', '--writer', 'A', '--command', broken, '--label', 'x'), /not saved/)
  assert.equal(existsSync(join(work, 'arms', 'F.jsonl')), false, 'a text without a usable answer is checked again later')
  for (const writer of ['A', 'B']) {
    assert.match(run('check', '--arm', 'S', '--writer', writer, '--command', fake, '--label', 'self'), /kept 4, corrected 2, removed 0/)
    assert.match(run('check', '--arm', 'F', '--writer', writer, '--command', fake, '--label', 'second'), /kept 2, corrected 2, removed 2/)
  }
  assert.match(run('judge', '--command', fake, '--label', 'judge'), /0 sentences still without a verdict/)
  const judged = readJsonl(join(work, 'judged.jsonl'))
  assert.equal(judged.filter((j) => j.kind === 'sentence').length, 8, 'a sentence shared by arms is judged once')
  const score = run('score', '--samples', '500')
  assert.match(score, /\| 0 \| 4 \| 12 \| 8 \| 66\.7 % \|/)
  assert.match(score, /\| S \| 4 \| 12 \| 4 \| 33\.3 % \|/)
  assert.match(score, /\| F \| 4 \| 8 \| 0 \| 0\.0 % \|/)
  assert.match(score, /objected, F minus S \| 2 \| -33\.3 \|/)
  assert.match(score, /Criterion .*: met/)
})
