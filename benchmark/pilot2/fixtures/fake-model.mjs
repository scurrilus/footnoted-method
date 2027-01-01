// A stand-in model for the tests of pilot 2. "largest" and "always" are errors.
// The writer checking itself finds only "largest"; a second check finds both.
let input = ''
process.stdin.on('data', (d) => (input += d)).on('end', () => {
  const section = (name) => JSON.parse(input.split(`\n## ${name}\n`)[1].split('\n## ')[0])
  let answer
  if (input.startsWith('# Task: check your own text')) {
    answer = section('Sentences to check').map((s) =>
      s.text.includes('largest') ? { id: s.id, verdict: 'partly', text: s.text.replace('largest', 'large'), reason: 'rank' } : { id: s.id, verdict: 'fully' })
  } else if (input.startsWith('# Task: check sentences written by someone else')) {
    answer = section('Cases').map((c) =>
      c.sentence.includes('largest') ? { id: c.id, verdict: 'partly', text: c.sentence.replace('largest', 'large'), reason: 'rank' }
        : c.sentence.includes('always') ? { id: c.id, verdict: 'not', text: '', reason: 'not in quote' }
          : { id: c.id, verdict: 'fully' })
  } else if (input.startsWith('# Task: judge sentences')) {
    answer = {
      sentences: section('Sentences').map((s) => ({ id: s.id, verdict: /largest|always/.test(s.sentence) ? 'partly' : 'fully', reason: '' })),
      texts: section('Texts').map((t) => ({ id: t.id, answered: true })),
    }
  }
  console.log(JSON.stringify({ result: JSON.stringify(answer), total_cost_usd: 0.01, usage: { output_tokens: 10 } }))
})
