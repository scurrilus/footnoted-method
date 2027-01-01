import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { readJsonl } from '../lib.mjs'
import { allowed, closestPassage, groupBatches, pageTitle, robotsAllow, splitHoldout, triage } from './lib.mjs'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))

test('only allowed hosts and their subdomains pass', () => {
  const allow = { hosts: [{ host: 'usgs.gov' }, { host: 'de.wikipedia.org' }] }
  assert.ok(allowed('https://earthquake.usgs.gov/x', allow))
  assert.ok(allowed('https://www.usgs.gov/x', allow))
  assert.equal(allowed('https://usgs.gov.evil.example/x', allow), null)
  assert.equal(allowed('https://en.wikipedia.org/wiki/X', allow), null)
  assert.equal(allowed('file:///etc/passwd', allow), null)
})

test('page titles lose their HTML entities', () => {
  assert.equal(pageTitle('<title>Fish &amp; Wildlife\n Service</title>'), 'Fish & Wildlife Service')
})

test('robots.txt is read for every program', () => {
  const robots = 'User-agent: Googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /private\nAllow: /private/open\n'
  assert.equal(robotsAllow(robots, '/page'), true)
  assert.equal(robotsAllow(robots, '/private/x'), false)
  assert.equal(robotsAllow(robots, '/private/open/y'), true)
  assert.equal(robotsAllow('User-agent: *\nDisallow: /', '/a'), false)
  assert.equal(robotsAllow('', '/a'), true)
})

test('only unanimous verdicts decide a case', () => {
  const j = (verdict, kind = 'none', unclear = false) => ({ verdict, kind, unclear_reference: unclear })
  assert.deepEqual(triage({ panel: [j('fully'), j('fully')] }, 3), { status: 'pending' })
  assert.equal(triage({ panel: [j('fully'), j('fully'), j('fully')] }, 3).supported, true)
  assert.deepEqual(triage({ panel: [j('partly', 'scope'), j('not', 'scope'), j('partly', 'addition')] }, 3), {
    status: 'decided', supported: false, kind: 'scope', agreement: '3/3',
  })
  assert.equal(triage({ panel: [j('fully'), j('partly', 'scope'), j('fully')] }, 3).status, 'borderline')
  assert.equal(triage({ panel: [j('fully'), j('fully'), j('fully', 'none', true)] }, 3).why, 'unclear reference')
})

test('the holdout takes whole pairs and is repeatable', () => {
  const cases = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, pair: i < 20 ? `p${i % 10}` : undefined }))
  const a = splitHoldout(cases, 0.3, 1)
  assert.equal(a.open.length + a.holdout.length, 40)
  for (const c of a.holdout) if (c.pair) assert.ok(a.holdout.filter((x) => x.pair === c.pair).length === 2)
  assert.deepEqual(splitHoldout(cases, 0.3, 1).holdout, a.holdout)
})

test('the closest passage is found for a quote that is not in the page', () => {
  const page = 'The dam was finished in 1936. The daily demand during construction of the dam was from 7,500 to 10,800 barrels. It is tall.'
  const best = closestPassage('The daily demand during construction was about 10,000 barrels.', page)
  assert.equal(best.passage, 'The daily demand during construction of the dam was from 7,500 to 10,800 barrels.')
  assert.ok(best.score > 0.5)
})

test('batches keep the members of a pair apart, however many there are', () => {
  const cases = Array.from({ length: 4 }, (_, i) => ({ id: `q${i}`, pair: 'p' }))
  const out = groupBatches(cases, 15, 1)
  assert.equal(out.length, 4)
})

test('the forge runs from topics to case files with stand-in models', async () => {
  const page = `<html><head><title>Hoover Dam FAQ</title></head><body><p>${'Background on the dam. '.repeat(30)}</p>
    <p>Reclamation had used only 5,862,000 barrels in its 27 years of construction activity preceding June 30, 1932.</p>
    <p>The daily demand during construction of the dam was from 7,500 to 10,800 barrels.</p></body></html>`
  const server = createServer((req, res) => {
    if (req.url === '/robots.txt') return res.end('User-agent: *\nDisallow: /private\n')
    if (req.url === '/page1') return res.end(page)
    res.statusCode = 404
    res.end()
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  const dir = mkdtempSync(join(tmpdir(), 'fm-forge-'))
  const allowFile = join(dir, 'allow.json')
  writeFileSync(allowFile, JSON.stringify({ hosts: [{ host: '127.0.0.1', license: 'test', family: 'test', lang: 'en' }] }))
  const fake = (mode = 'strict') => `node ${here('./fixtures/fake-model.mjs')} ${mode}`
  const judges = ['--judge', `a=${fake()}`, '--judge', `b=${fake()}`, '--judge', `c=${fake('lenient')}`]
  const work = join(dir, 'work')
  const casesDir = join(dir, 'cases')
  execFileSync('mkdir', ['-p', casesDir])
  const forge = async (...args) =>
    new Promise((resolve, reject) => {
      // Asynchronous, so that the server above can answer while the forge runs.
      import('node:child_process').then(({ execFile }) =>
        execFile('node', [here('./forge.mjs'), ...args, '--work', work, '--allow', allowFile, '--cases-dir', casesDir],
          { env: { ...process.env, FAKE_BASE: base }, encoding: 'utf8' }, (err, stdout, stderr) => (err ? reject(new Error(`${args[0]}: ${stderr}`)) : resolve(stdout))),
      )
    })
  try {
    await forge('topics', '--command', fake())
    assert.equal(JSON.parse(readFileSync(join(work, 'topics.json'), 'utf8'))[0].urls.length, 2, 'the address of another host is dropped')
    const fetched = await forge('fetch', '--delay', '0')
    assert.match(fetched, /stored 1, refused 1/)
    await forge('write', '--command', fake(), '--label', 'writer')
    const extracted = await forge('extract')
    assert.match(extracted, /2 with the quote found, 1 with a quote that is not in the page/)
    await forge('panel', ...judges)
    assert.match(await forge('triage'), /decided 2 \(1 errors, 1 sound\), borderline 1/)
    await forge('plant', '--command', fake())
    await forge('panel', ...judges, '--in', join(work, 'planted.jsonl'), '--out', join(work, 'planted.judged.jsonl'))
    await forge('triage', '--in', join(work, 'planted.judged.jsonl'))
    assert.match(await forge('screen', '--command', fake(), '--label', 'screen'), /2 of 2 screened, 1 accepted/)
    await forge('freeze', '--name', 'test-set', '--holdout', '0')
    const cases = readJsonl(join(casesDir, 'test-set.jsonl'))
    assert.deepEqual(cases.map((c) => [c.origin, c.supported, c.kind]).sort(), [
      ['natural', false, 'reference'],
      ['natural', true, 'none'],
      ['planted', false, 'scope'],
    ])
    assert.ok(cases.every((c) => c.id.startsWith('F-')), 'planted and natural cases share one prefix')
    const sound = cases.find((c) => c.supported)
    assert.equal(cases.find((c) => c.origin === 'planted').pair, sound.id)
    assert.equal(sound.pair, sound.id)
    assert.ok(existsSync(join(casesDir, 'test-set-holdout.sha256')))
    const border = readJsonl(join(casesDir, 'test-set-borderline.jsonl'))
    assert.equal(border.length, 1, 'the case the judges disagreed on is published for people')
    assert.equal(border[0].supported, null)
    assert.equal(border[0].origin, 'misquote')
    await assert.rejects(forge('freeze', '--name', 'test-set'), /never overwritten/)
  } finally {
    server.close()
  }
})

test('every call is recorded with its cost, and the budget stops further calls', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fm-budget-'))
  const allowFile = join(dir, 'allow.json')
  writeFileSync(allowFile, JSON.stringify({ hosts: [{ host: '127.0.0.1', license: 'test', family: 'test', lang: 'en' }] }))
  const run = (...args) =>
    execFileSync('node', [here('./forge.mjs'), ...args, '--work', join(dir, 'work'), '--allow', allowFile], {
      env: { ...process.env, FAKE_COST: '0.6', FAKE_BASE: 'http://127.0.0.1:9' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    })
  const fake = `node ${here('./fixtures/fake-model.mjs')}`
  run('topics', '--command', fake, '--budget', '1')
  run('topics', '--command', fake, '--budget', '1')
  const costs = readJsonl(join(dir, 'work', 'costs.jsonl'))
  assert.deepEqual(costs.map((c) => [c.step, c.cost]), [['topics', 0.6], ['topics', 0.6]])
  assert.throws(() => run('topics', '--command', fake, '--budget', '1'), /budget of 1 US dollars is used up/)
  assert.equal(readJsonl(join(dir, 'work', 'costs.jsonl')).length, 2, 'no call was made after the budget was reached')
  assert.match(run('status'), /costs recorded: 1\.20 US dollars in 2 calls/)
})

test('judgements made before the budget stop are kept', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fm-keep-'))
  const work = join(dir, 'work')
  execFileSync('mkdir', ['-p', work])
  const cases = ['a', 'b', 'c'].map((x) => ({ id: `F-${x}`, title: 'T', context: '', passage: `Passage ${x}.`, statement: `Statement ${x}.` }))
  writeFileSync(join(work, 'candidates.jsonl'), cases.map((c) => JSON.stringify(c)).join('\n') + '\n')
  const fake = `node ${here('./fixtures/fake-model.mjs')}`
  const run = () =>
    execFileSync('node', [here('./forge.mjs'), 'panel', '--judge', `j=${fake}`, '--size', '1', '--parallel', '1', '--budget', '1', '--work', work], {
      env: { ...process.env, FAKE_COST: '0.6' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    })
  assert.throws(run, /budget of 1 US dollars is used up/)
  const judged = readJsonl(join(work, 'judged.jsonl'))
  assert.equal(judged.filter((c) => c.panel.length === 1).length, 2, 'the two paid judgements are saved')
})
