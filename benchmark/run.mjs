// Puts the cases to a model and records its verdicts.
//
//   node benchmark/run.mjs --cases benchmark/cases/open.jsonl --out benchmark/results/NAME.json \
//     --model LABEL --command 'YOUR COMMAND'
//
// The command receives instructions and cases on standard input and must print
// the answer. If it prints JSON with a "result" field, that field is read and
// "usage" and "total_cost_usd" are recorded.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { parseArgs } from 'node:util'
import { ROOT, batches, fingerprint, instructions, parseAnswer, readJsonl, visible } from './lib.mjs'

const { values: o } = parseArgs({
  options: {
    cases: { type: 'string', default: `${ROOT}/benchmark/cases/open.jsonl` },
    out: { type: 'string' },
    model: { type: 'string' },
    command: { type: 'string' },
    size: { type: 'string', default: '20' },
    parallel: { type: 'string', default: '6' },
    seed: { type: 'string', default: '1' },
    limit: { type: 'string' },
    'no-rules': { type: 'boolean', default: false },
  },
})
if (!o.out || !o.model || !o.command) {
  console.error('--out, --model and --command are required')
  process.exit(2)
}
if (existsSync(o.out)) {
  console.error(`${o.out} exists. Results are never overwritten.`)
  process.exit(2)
}

const sources = JSON.parse(readFileSync(`${ROOT}/benchmark/cases/sources.json`, 'utf8'))
const cases = readJsonl(o.cases).map((c) => ({ title: sources[c.source]?.title ?? c.source, ...c }))
const text = instructions({ rules: !o['no-rules'] })
const all = batches(cases, Number(o.size), Number(o.seed))
const queue = (o.limit ? all.slice(0, Number(o.limit)) : all).map((batch, i) => ({ batch, i }))
const total = queue.length
const answers = []
const missing = []
const usage = { input: 0, cached: 0, output: 0, cost_usd: 0, calls: 0 }

function call(input) {
  return new Promise((resolve) => {
    // Outside the repository, so that no local instructions reach the model.
    const child = spawn(o.command, { shell: true, cwd: tmpdir(), stdio: ['pipe', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => (out += d))
    child.on('close', () => resolve(out))
    child.stdin.on('error', () => {})
    child.stdin.end(input)
  })
}

async function ask(batch) {
  const raw = await call(`${text}\n## Cases\n\n${JSON.stringify(batch.map(visible), null, 1)}\n`)
  usage.calls += 1
  let answer = raw
  try {
    const parsed = JSON.parse(raw)
    if (typeof parsed.result === 'string') {
      answer = parsed.result
      const u = parsed.usage ?? {}
      usage.input += (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0)
      usage.cached += u.cache_read_input_tokens ?? 0
      usage.output += u.output_tokens ?? 0
      usage.cost_usd += parsed.total_cost_usd ?? 0
    }
  } catch {
    // Plain text answer.
  }
  return parseAnswer(answer, batch.map((c) => c.id))
}

const started = new Date()
async function worker() {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const first = await ask(job.batch)
    answers.push(...first.answers)
    if (first.missing.length > 0) {
      const second = await ask(job.batch.filter((c) => first.missing.includes(c.id)))
      answers.push(...second.answers)
      missing.push(...second.missing)
    }
    console.log(`batch ${job.i + 1} of ${total} done`)
  }
}
await Promise.all(Array.from({ length: Number(o.parallel) }, worker))

usage.cost_usd = Number(usage.cost_usd.toFixed(4))
writeFileSync(
  o.out,
  `${JSON.stringify(
    {
      model: o.model,
      started: started.toISOString(),
      seconds: Math.round((Date.now() - started) / 1000),
      rules: !o['no-rules'],
      instructions: fingerprint(text),
      cases: fingerprint(readFileSync(o.cases, 'utf8')),
      batch_size: Number(o.size),
      seed: Number(o.seed),
      usage,
      unanswered: missing,
      answers: answers.sort((a, b) => (a.id < b.id ? -1 : 1)),
    },
    null,
    1,
  )}\n`,
)
console.log(`${answers.length} answers, ${missing.length} unanswered`)
