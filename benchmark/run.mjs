// Puts the cases to a model and records its verdicts.
//
//   node benchmark/run.mjs --cases benchmark/cases/open.jsonl --out benchmark/results/NAME.json \
//     --model LABEL --command 'YOUR COMMAND'
//
// The command receives instructions and cases on standard input and must print
// the answer. If it prints JSON with a "result" field, that field is read and
// "usage" and "total_cost_usd" are recorded. `claude --output-format json` and
// readers/chat.mjs print this format. If an answered call gives no cost, the
// cost of the run is recorded as null.
//
// If more than --max-unanswered of the cases stay unanswered, or every call of
// the command fails, the run is written to NAME.incomplete.json instead and the
// script exits with 1. The first batch runs alone. If it gets no answer at all,
// no further batch is started.
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { parseArgs } from 'node:util'
import { ROOT, batches, fingerprint, instructions, parseAnswer, problems, readJsonl, visible } from './lib.mjs'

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
    'max-unanswered': { type: 'string', default: '0.02' },
    'no-rules': { type: 'boolean', default: false },
  },
})
if (!o.out || !o.model || !o.command) {
  console.error('--out, --model and --command are required')
  process.exit(2)
}
const maxUnanswered = Number(o['max-unanswered'])
if (!(maxUnanswered >= 0 && maxUnanswered <= 1)) {
  console.error('--max-unanswered must be a share between 0 and 1, for example 0.02')
  process.exit(2)
}
const whole = (name, min) => {
  const n = Number(o[name])
  if (!Number.isInteger(n) || n < min) {
    console.error(`--${name} must be a whole number of at least ${min}`)
    process.exit(2)
  }
  return n
}
const size = whole('size', 1)
const parallel = whole('parallel', 1)
const seed = whole('seed', 0)
const limit = o.limit === undefined ? undefined : whole('limit', 1)
const incompleteOut = o.out.replace(/(\.json)?$/, '.incomplete.json')
for (const path of [o.out, incompleteOut]) {
  if (existsSync(path)) {
    console.error(`${path} exists. Results are never overwritten.`)
    process.exit(2)
  }
}

/** Which state of the repository the run was made with. Null outside a git checkout. */
function git(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return null
  }
}
const commit = git(['rev-parse', 'HEAD'])
const changed = commit ? git(['status', '--porcelain', '--', 'method', 'benchmark/prompt.md', 'benchmark/lib.mjs', 'benchmark/run.mjs', 'benchmark/cases/sources.json']) : null

const sources = JSON.parse(readFileSync(`${ROOT}/benchmark/cases/sources.json`, 'utf8'))
const cases = readJsonl(o.cases).map((c) => ({ title: sources[c.source]?.title ?? c.source, ...c }))
const text = instructions({ rules: !o['no-rules'] })
const all = batches(cases, size, seed)
const planned = limit ? all.slice(0, limit) : all
const queue = planned.map((batch, i) => ({ batch, i }))
const total = queue.length
const answers = []
const usage = { input: 0, cached: 0, output: 0, cost_usd: 0, calls: 0, failed_calls: 0 }
let costUnknown = false

function call(input) {
  return new Promise((resolve) => {
    // Outside the repository, so that no local instructions reach the model.
    const child = spawn(o.command, { shell: true, cwd: tmpdir(), stdio: ['pipe', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => (out += d))
    child.on('error', () => resolve({ out, code: -1 }))
    child.on('close', (code) => resolve({ out, code }))
    child.stdin.on('error', () => {})
    child.stdin.end(input)
  })
}

async function ask(batch) {
  const { out: raw, code } = await call(`${text}\n## Cases\n\n${JSON.stringify(batch.map(visible), null, 1)}\n`)
  usage.calls += 1
  const failed = code !== 0
  if (failed) {
    usage.failed_calls += 1
    console.error(`the command exited with code ${code}`)
  }
  let answer = raw
  let cost = null
  try {
    const parsed = JSON.parse(raw)
    if (typeof parsed.result === 'string') {
      answer = parsed.result
      const u = parsed.usage ?? {}
      usage.input += (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0)
      usage.cached += u.cache_read_input_tokens ?? 0
      usage.output += u.output_tokens ?? 0
      if (typeof parsed.total_cost_usd === 'number') cost = parsed.total_cost_usd
    }
  } catch {
    // Plain text answer.
  }
  if (cost !== null) usage.cost_usd += cost
  // One answered call without a price makes the total unknown, not lower.
  else if (!failed) costUnknown = true
  return { failed, ...parseAnswer(answer, batch.map((c) => c.id)) }
}

/** Asks one batch, and once more for the cases left unanswered. Returns how many answers it got. */
async function run(job) {
  const first = await ask(job.batch)
  answers.push(...first.answers)
  let count = first.answers.length
  if (first.missing.length > 0) {
    const second = await ask(job.batch.filter((c) => first.missing.includes(c.id)))
    answers.push(...second.answers)
    count += second.answers.length
  }
  console.log(`batch ${job.i + 1} of ${total} done`)
  return count
}

async function worker() {
  for (let job = queue.shift(); job; job = queue.shift()) await run(job)
}

const started = new Date()
// The first batch runs alone. A command that gives no answer at all, whatever
// its exit code, will give none for the other batches either.
if (queue.length > 0 && (await run(queue.shift())) === 0 && queue.length > 0) {
  console.error('the first batch got no answer, no further batch is started')
} else {
  await Promise.all(Array.from({ length: parallel }, worker))
}

const asked = planned.flat()
const answered = new Set(answers.map((a) => a.id))
const missing = asked.map((c) => c.id).filter((id) => !answered.has(id))
const found = problems({
  asked: asked.length,
  unanswered: missing.length,
  calls: usage.calls,
  failedCalls: usage.failed_calls,
  maxUnanswered,
})

usage.cost_usd = costUnknown ? null : Number(usage.cost_usd.toFixed(4))
const path = found.length > 0 ? incompleteOut : o.out
writeFileSync(
  path,
  `${JSON.stringify(
    {
      model: o.model,
      started: started.toISOString(),
      seconds: Math.round((Date.now() - started) / 1000),
      rules: !o['no-rules'],
      instructions: fingerprint(text),
      cases: fingerprint(readFileSync(o.cases, 'utf8')),
      batch_size: size,
      seed,
      command: o.command,
      commit,
      uncommitted_changes: changed === null ? null : changed !== '',
      node: process.version,
      ...(found.length > 0 ? { problems: found } : {}),
      usage,
      unanswered: missing,
      answers: answers.sort((a, b) => (a.id < b.id ? -1 : 1)),
    },
    null,
    1,
  )}\n`,
)
console.log(`${answers.length} answers, ${missing.length} unanswered, ${usage.failed_calls} of ${usage.calls} calls failed`)
if (found.length > 0) {
  console.error(`\nThis run must not be used:\n- ${found.join('\n- ')}\nIt was written to ${path}.`)
  // Not process.exit(): on a pipe it can cut off the lines above.
  process.exitCode = 1
}
