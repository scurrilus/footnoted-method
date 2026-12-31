// A stand-in for every model the forge calls, for tests. It answers by task.
// The first argument sets how a judge decides: strict or lenient.
const mode = process.argv[2] ?? 'strict'
let input = ''
process.stdin.on('data', (d) => (input += d)).on('end', () => {
  const cases = () => JSON.parse(input.split('## Cases')[1].trim().replace(/\n## Answer[\s\S]*$/, ''))
  if (input.startsWith('# Task: topics')) {
    const base = process.env.FAKE_BASE
    print([{ topic: 'Concrete at the dam', lang: 'en', questions: ['How much cement was used?'], urls: [`${base}/page1`, `${base}/private/x`, 'https://not-allowed.example/a'] }])
  } else if (input.startsWith('# Task: write')) {
    const page = /### (W-[0-9a-f]+):/.exec(input)[1]
    const quote = 'Reclamation had used only 5,862,000 barrels in its 27 years of construction activity preceding June 30, 1932.'
    print({
      sentences: [
        { text: 'In the 27 years before mid-1932, Reclamation used 5,862,000 barrels.', source: page, quote },
        { text: 'In the 27 years before mid-1932, the whole country used 5,862,000 barrels.', source: page, quote },
        { text: 'Daily demand reached about 10,000 barrels.', source: page, quote: 'The daily demand during construction was about 10,000 barrels.' },
      ],
    })
  } else if (input.startsWith('# Task: judge')) {
    print(cases().map((c) => {
      if (/whole country|all of|record/.test(c.statement)) return { id: c.id, verdict: 'partly', kind: /all of/.test(c.statement) ? 'scope' : /record/.test(c.statement) ? 'addition' : 'reference', unclear_reference: false, reason: 'test' }
      if (/Daily demand/.test(c.statement) && mode === 'strict') return { id: c.id, verdict: 'partly', kind: 'number', unclear_reference: false, reason: 'test' }
      return { id: c.id, verdict: 'fully', kind: 'none', unclear_reference: false, reason: '' }
    }))
  } else if (input.startsWith('# Task: plant')) {
    const list = JSON.parse(/## Cases\n\n([\s\S]*?)\n\n## Answer/.exec(input)[1])
    print(list.map((c) => ({ id: c.id, variants: [{ statement: c.statement.replace('Reclamation', 'all of Reclamation'), kind: 'scope' }, { statement: `${c.statement} It was a record.`, kind: 'addition' }] })))
  } else {
    // The benchmark reader: it misses the change of scope, and finds everything else.
    print(cases().map((c) => ({ id: c.id, verdict: /all of/.test(c.statement) ? 'fully' : 'partly', reason: '' })))
  }
})
// With FAKE_COST, the answer comes wrapped like `claude --output-format json` prints it.
const print = (x) =>
  console.log(JSON.stringify(process.env.FAKE_COST ? { result: JSON.stringify(x), total_cost_usd: Number(process.env.FAKE_COST), usage: { input_tokens: 10, output_tokens: 5 } } : x))
