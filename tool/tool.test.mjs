import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { check, independentGroups } from './checks.mjs'
import { validate } from './schema.mjs'
import { parse, splitSentences } from './markdown.mjs'
import { guessLang, missingNumbers, numbers, readings } from './numbers.mjs'
import { contextBefore, findQuote, htmlToText } from './quote.mjs'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const cli = here('./cli.mjs')
const values = (text, lang) => numbers(text, lang).map((n) => [...n.values])

test('numbers are read the English and the German way', () => {
  assert.deepEqual([...readings('5,862,000')], [5862000])
  assert.deepEqual([...readings('5.862.000')], [5862000])
  assert.deepEqual([...readings('3.3')], [3.3])
  assert.deepEqual([...readings('12,8')], [12.8])
  assert.deepEqual([...readings('1,000')].sort(), [1, 1000])
  assert.deepEqual(values('5.5 million people'), [[5500000]])
  assert.deepEqual(values('two weeks, a thousand glides'), [[2], [1000]])
  assert.deepEqual(values('2 Billionen Euro', 'de'), [[2e12]])
  assert.deepEqual(values('2 billion dollars', 'en'), [[2e9]])
})

test('a statement number missing from the quote is found', () => {
  const quote = 'Reclamation had used only 5,862,000 barrels in its 27 years of construction activity preceding June 30, 1932.'
  assert.deepEqual(missingNumbers('In the 27 years before mid-1932, Reclamation used only 5,862,000 barrels.', [quote]), [])
  assert.deepEqual(missingNumbers('Reclamation used only 58,620,000 barrels.', [quote]).map((m) => m.raw), ['58,620,000'])
  assert.deepEqual(missingNumbers('In the 27 years before mid-1930, it used them.', [quote]).map((m) => m.raw), ['1930'])
  assert.deepEqual(missingNumbers('It used about 5.9 million barrels.', [quote]), [{ raw: '5.9 million', close: true }])
  assert.deepEqual(missingNumbers('It used 5.9 million barrels.', [quote]), [{ raw: '5.9 million', close: false }])
  assert.deepEqual(missingNumbers('The railroad cut the journey to about a week.', ['shortened a journey to about one week']), [])
  assert.deepEqual(missingNumbers('It lasted five years.', ['five years of continuous residence']), [])
  assert.deepEqual(missingNumbers('Am 5.3.2020 begann es.', ['Am 5.3.2020 begann es.'], 'de'), [])
  assert.deepEqual(missingNumbers('Am 5.3.2020 begann es.', ['Am 6.3.2020 begann es.'], 'de').map((m) => m.raw), ['5.3.2020'])
  // A quote is read in its own language, not in the sentence's (FM-07: "billion").
  assert.deepEqual(missingNumbers('Auf Darlehen entfallen 385,8 Milliarden Euro.', ['of which, loans €385.8 billion'], 'de'), [])
  assert.deepEqual(missingNumbers('Der Fonds erhält 10,9 Milliarden Euro.', [{ text: 'Just Transition Fund (JTF) €10.9 billion', lang: 'en' }], 'de'), [])
  assert.deepEqual(missingNumbers('Die Schulden betragen 2 Milliarden Euro.', [{ text: 'Die Schulden betragen 2 Billionen Euro.', lang: 'de' }], 'de').map((m) => m.raw), ['2 Milliarden'])
  assert.deepEqual(missingNumbers('The debt is 2 billion euros.', [{ text: 'Die Schulden betragen 2 Billionen Euro.', lang: 'de' }], 'en').map((m) => m.raw), ['2 billion'])
  // Without a sign of its language, "billion" in a quote is read both ways, and such a match is marked.
  assert.deepEqual(missingNumbers('Der Fonds erhält 10,9 Milliarden Euro.', ['Just Transition Fund (JTF) €10.9 billion'], 'de'), [{ raw: '10,9 Milliarden', close: false, scale: true }])
})

test('quotes are found word for word, allowing what a copy cannot keep', () => {
  const page = 'The flood “damaged” several\nhouses near the mill. Later it rained. The re-\nport says more.'
  assert.ok(findQuote('The flood "damaged" several houses', page) >= 0)
  assert.ok(findQuote('The flood "damaged" […] near the mill.', page) >= 0)
  assert.ok(findQuote('The report says more.', page) >= 0)
  assert.equal(findQuote('The flood destroyed several houses', page), -1)
  assert.equal(findQuote('near the mill … The flood', page), -1)
  assert.equal(contextBefore('Later it rained.', page), 'The flood "damaged" several houses near the mill.')
  assert.equal(htmlToText('<p>a&nbsp;b</p><script>x()</script><p>c &amp; d&rsquo;s</p>'), 'a b\nc & d’s')
  assert.equal(htmlToText('<p>H<sub>2</sub>O f&uuml;r <b>alle</b> &#99999999;</p>'), 'H2O für alle &#99999999;')
  // A ">" inside a quoted attribute, as in Wikipedia's data-mw JSON, does not end the tag.
  assert.equal(htmlToText(`<table data-mw='{"wt":"1918<ref name=\\"npr\\"/>"}'><tr><td>Deaths 25-50 million</td></tr></table>`), 'Deaths 25-50 million')
  assert.equal(htmlToText('<span title="a > b">x</span>y'), 'xy')
  assert.ok(findQuote('a well-known fact', 'This is a well-\nknown fact.') >= 0)
  // A quote that ends a sentence early, or capitalises its first word, is still the page's text.
  assert.ok(findQuote('The contractors were allowed seven years.', 'The contractors were allowed seven years, but finished early.') >= 0)
  assert.ok(findQuote('the epidemic killed 50 million.', 'The epidemic killed 50 million.') >= 0)
  assert.equal(findQuote('The contractors were allowed eight years.', 'The contractors were allowed seven years.'), -1)
})

test('sentences are split without breaking at abbreviations', () => {
  assert.deepEqual(splitSentences('It costs 3.5 m. Dr. Smith agreed.[^1] {core} No. 2 followed. The end.'), [
    'It costs 3.5 m.',
    'Dr. Smith agreed.[^1] {core}',
    'No. 2 followed.',
    'The end.',
  ])
  assert.deepEqual(splitSentences('Er kam z. B. spät. Dann ging er.'), ['Er kam z. B. spät.', 'Dann ging er.'])
})

test('sources that share host, publisher or origin are one group', () => {
  const groups = independentGroups([
    { id: 'a', url: 'https://www.x.example/1', publisher: 'X' },
    { id: 'b', url: 'https://x.example/2', publisher: 'Y' },
    { id: 'c', url: 'https://z.example', publisher: 'Z', agency: 'AP' },
    { id: 'd', url: 'https://w.example', publisher: 'W', agency: 'ap' },
    { id: 'e', url: 'https://v.example', publisher: 'V', taken_from: 'a' },
    { id: 'f', url: 'https://u.example', publisher: 'U' },
  ])
  assert.deepEqual(groups.map((g) => g.sort().join('')).sort(), ['abe', 'cd', 'f'])
  // doi.org serves many publishers; sharing it says nothing about origin.
  const doi = independentGroups([
    { id: 'a', url: 'https://doi.org/10.1/a', publisher: 'A' },
    { id: 'b', url: 'https://doi.org/10.2/b', publisher: 'B' },
  ])
  assert.equal(doi.length, 2)
})

test('the example text passes the machine checks', () => {
  const out = spawnSync('node', [cli, 'check', here('./examples/bridges.md'), '--json'], { encoding: 'utf8' })
  assert.equal(out.status, 0, out.stdout)
  const { findings, summary } = JSON.parse(out.stdout)
  assert.deepEqual(findings.filter((f) => f.status !== 'judgement'), [])
  assert.deepEqual(summary, { checkers: ['person:second reader'], changed: 1, removed: 0 })
})

test('the broken text fails where it should', () => {
  const out = spawnSync('node', [cli, 'check', here('./fixtures/broken.md'), '--json'], { encoding: 'utf8' })
  assert.equal(out.status, 1)
  const seen = new Set(JSON.parse(out.stdout).findings.filter((f) => f.status !== 'judgement').map((f) => `${f.rule} ${f.where}`))
  for (const expected of [
    'FM-01 s2', 'FM-01 s3', 'FM-02 s1', 'FM-05 s1', 'FM-05 -', 'FM-07 s1', 'FM-07 s4', 'FM-08 s1', 'FM-09 paper',
    'FM-13 failed attempt 1', 'FM-14 paper', 'FM-15 s1', 'FM-15 s2', 'FM-15 s4',
  ]) assert.ok(seen.has(expected), `${expected} missing`)
})

test('every rule example of the method is told apart from its counterexample', () => {
  // FM-03: the counterexample of the rule says more than the quote; only reading finds it.
  // FM-07: a number that is not in the quote is found by the script.
  const base = {
    title: 't', lang: 'en', access_setting: 'open', level: 'no result',
    sources: [{ id: 'a', title: 'A', publisher: 'A', url: 'https://a.example', accessed: '2026-01-01', reader_access: 'open' }],
  }
  const sentence = (text, quote) => ({ ...base, sentences: [{ id: 's1', kind: 'claim', core: true, text, refs: [{ source: 'a', quote }] }] })
  const fm07 = (r) => check(r).filter((f) => f.rule === 'FM-07' && f.status === 'warning')
  assert.equal(fm07(sentence('Traffic fell by 57 % to 82 %.', 'fell by 57 % on the first, 73 % on the second and 82 % on the third')).length, 0)
  assert.equal(fm07(sentence('Traffic fell by 57 % to 85 %.', 'fell by 57 % on the first, 73 % on the second and 82 % on the third')).length, 1)
})

test('convert keeps sentences, references and checks', () => {
  const { result, errors } = parse(readFileSync(here('./examples/bridges.md'), 'utf8'))
  assert.deepEqual(errors, [])
  assert.equal(result.sentences.length, 4)
  assert.equal(result.sentences[1].core, true)
  assert.equal(result.sentences[1].refs.length, 2)
  assert.equal(result.checks.length, 5)
  assert.equal(result.checks[1].checked_text, 'Traffic on the bridges fell by 57 % to 73 %.')
  assert.deepEqual(parse('One.[^9]').errors, ['s1: footnote [^9] is not defined'])
  const headed = parse('### Background\n\nThe rate rose.[^1]\n\n## Checks\n\n- s1 | verdict=fully | separate=yes\n\n[^1]: a | "x"')
  assert.deepEqual(headed.result.sentences.map((x) => x.text), ['The rate rose.'])
  assert.equal(headed.warnings.length, 1, 'a check of a numbered sentence without checked= is flagged')
  assert.equal(parse('The rate rose.[^1] {#rate}\n\n## Checks\n\n- rate | verdict=fully | separate=yes\n\n[^1]: a | "x"').warnings.length, 0)
})

test('review records a finding for every unchecked sentence and nothing else', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fm-review-'))
  const file = join(dir, 'text.json')
  const { result } = parse(readFileSync(here('./examples/bridges.md'), 'utf8'))
  result.sources = result.sources.map(({ snapshot, ...s }) => s)
  result.checks = result.checks.filter((c) => c.sentence !== 's3')
  result.sentences[0].text = 'Northam introduced tolls on its bridges in 2024.'
  result.sentences.push({ id: 'c1', kind: 'conclusion', rests_on: ['s2'], text: 'The tolls worked.', refs: [] })
  writeFileSync(file, JSON.stringify(result))
  const reader = `node ${here('./fixtures/reader.mjs')} partly`
  execFileSync('node', [cli, 'review', file, '--command', reader, '--checker', 'model:test'], { encoding: 'utf8' })
  const after = JSON.parse(readFileSync(file, 'utf8'))
  const added = after.checks.filter((c) => c.checker === 'model:test')
  assert.deepEqual(added.map((c) => [c.sentence, c.round, c.verdict]).sort(), [['c1', 1, 'partly'], ['s1', 2, 'partly'], ['s3', 1, 'partly']])
  assert.equal(added.find((c) => c.sentence === 's1').checked_text, 'Northam introduced tolls on its bridges in 2024.')
})

/** Enough of JSON Schema for this schema: type, required, properties, items, enum, const, pattern, $ref. */
test('convert writes what the schema describes', () => {
  const schema = JSON.parse(readFileSync(here('../schema/result.schema.json'), 'utf8'))
  const { result } = parse(readFileSync(here('./examples/bridges.md'), 'utf8'))
  assert.deepEqual(validate(schema, result), [])
  assert.ok(validate(schema, { ...result, sources: [{ id: 'x' }] }).length > 0)
})

test('check compares the input with the format and names typos', () => {
  const schema = JSON.parse(readFileSync(here('../schema/result.schema.json'), 'utf8'))
  const { result } = parse(readFileSync(here('./examples/bridges.md'), 'utf8'))
  const format = (r) => check(r, { schema }).filter((f) => f.rule === 'format').map((f) => [f.status, f.where])
  assert.deepEqual(format(result), [], 'the example follows the format')
  const broken = structuredClone(result)
  broken.sources[0].reader_acess = 'open'
  broken.level = 'proven'
  broken.checks[0].round = 0
  delete broken.sentences[0].kind
  assert.deepEqual(format(broken).sort(), [
    ['violation', '$.checks[0].round'],
    ['violation', '$.sentences[0].kind'],
    ['warning', '$.sources[0].reader_acess'],
  ])
  assert.ok(check(broken, { schema }).some((f) => f.rule === 'FM-05' && f.message.includes('proven')), 'FM-05 reports the unknown level, the format does not repeat it')
  delete broken.sources[0].reader_access
  assert.equal(format(broken).filter(([, w]) => w === '$.sources[0].reader_access').length, 0, 'FM-14 reports the missing route already')
})

test('the language of a quote is guessed from its words, or left open', () => {
  assert.equal(guessLang('of which, loans €385.8 billion'), 'en')
  assert.equal(guessLang('Die Schulden der Stadt sind gestiegen.'), 'de')
  assert.equal(guessLang('Just Transition Fund (JTF) €10.9 billion'), null)
})

test('--fetch respects robots.txt and records every response with its date', async () => {
  const { createServer } = await import('node:http')
  const { execFile } = await import('node:child_process')
  const server = createServer((req, res) => {
    if (req.url === '/robots.txt') return res.end('User-agent: *\nDisallow: /private\n')
    if (req.url === '/ok') return res.end('<p>Traffic fell by 57 % on the first bridge.</p>')
    if (req.url === '/moved') return res.writeHead(302, { location: '/ok' }).end()
    res.statusCode = 403
    res.end()
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  const dir = mkdtempSync(join(tmpdir(), 'fm-fetch-'))
  const file = join(dir, 'text.md')
  const source = (id, path) => `- ${id} | title=T | publisher=P${id} | url=${base}${path} | accessed=2027-01-01 | reader_access=open`
  writeFileSync(file, `---\ntitle: t\nlang: en\naccess_setting: open\nlevel: no result\n---\n\nTraffic fell by 57 %.[^1] {#s1}\n\n## Sources\n\n${[source('a', '/ok'), source('b', '/private/x'), source('c', '/gone'), source('d', '/moved')].join('\n')}\n\n[^1]: a | "Traffic fell by 57 % on the first bridge."\n`)
  try {
    const out = await new Promise((resolve) =>
      execFile('node', [here('./cli.mjs'), 'check', file, '--fetch', '--json'], { encoding: 'utf8' }, (err, stdout) => resolve(stdout)),
    )
    const { fetched, findings } = JSON.parse(out)
    const by = Object.fromEntries(fetched.map((r) => [r.source, r]))
    assert.equal(by.a.status, 200)
    assert.match(by.a.date, /^\d{4}-\d{2}-\d{2}$/)
    assert.equal(by.b.refused, 'robots', 'a path that robots.txt refuses is not fetched')
    assert.equal(by.c.status, 403)
    assert.equal(by.d.final_url, `${base}/ok`)
    const of = (rule, status) => findings.filter((f) => f.rule === rule && f.status === status).map((f) => f.where)
    assert.deepEqual(of('FM-14', 'judgement'), ['b'])
    assert.deepEqual(of('FM-14', 'warning'), ['c'])
    assert.deepEqual(of('FM-09', 'judgement'), ['d'])
    assert.ok(!findings.some((f) => f.rule === 'FM-02' && f.status === 'violation'), 'the fetched page is used for the quote check')
  } finally {
    server.close()
  }
})
