// A reader for any provider with an OpenAI-compatible chat completions API:
// OpenAI, Google Gemini, OpenRouter, Vercel AI Gateway, a local Ollama and
// others. Use it as the --command of run.mjs:
//
//   node benchmark/run.mjs --model 'gpt-5 medium' --out /tmp/gpt.json --limit 1 \
//     --command 'node /PATH/TO/benchmark/readers/chat.mjs --model gpt-5 --effort medium'
//
// It reads the task from standard input and prints JSON in the format run.mjs
// reads: "result", "usage" and "total_cost_usd". The key is read from the
// environment variable named by --key-env and never printed. Without --price-in
// and --price-out the cost is unknown and recorded as null.
//
// The model gets only a short system prompt and the task. It has no tools and
// no instruction files, so nothing else reaches it.
//
// With --batch, the request goes through the Batch API of OpenAI instead: it is
// uploaded as a batch of one, and the reader waits until it is done. Batch
// requests cost about half and have limits of their own, but take minutes to
// hours. Give the Batch prices of the price list as --price-in and --price-out.
import { parseArgs } from 'node:util'

const { values: o } = parseArgs({
  options: {
    model: { type: 'string' },
    // No default from the environment: the key must only go where the command says.
    'base-url': { type: 'string', default: 'https://api.openai.com/v1' },
    'key-env': { type: 'string', default: 'OPENAI_API_KEY' },
    effort: { type: 'string' },
    system: { type: 'string', default: 'You are a careful reader. Follow the instructions in the message.' },
    'price-in': { type: 'string' },
    'price-cached': { type: 'string' },
    'price-out': { type: 'string' },
    timeout: { type: 'string', default: '600' },
    attempts: { type: 'string', default: '3' },
    batch: { type: 'boolean', default: false },
    poll: { type: 'string', default: '30' },
    'batch-hours': { type: 'string', default: '24' },
    'max-tokens': { type: 'string' },
  },
})

const fail = (message) => {
  console.error(`chat.mjs: ${message}`)
  process.exit(1)
}
if (!o.model) fail('--model is required')
// An empty --key-env sends no key, for local servers. Inside a single-quoted
// --command, write it as --key-env= .
const key = o['key-env'] ? process.env[o['key-env']] : ''
if (o['key-env'] && !key) fail(`the environment variable ${o['key-env']} is not set`)

const prices = ['price-in', 'price-cached', 'price-out'].map((name) => (o[name] === undefined ? undefined : Number(o[name])))
if (prices.some((p) => p !== undefined && !(p >= 0))) fail('prices must be US dollars per million tokens, for example 1.25')
if ((prices[0] === undefined) !== (prices[2] === undefined)) fail('give both --price-in and --price-out, or neither')

let task = ''
for await (const chunk of process.stdin) task += chunk
if (!task.trim()) fail('no task on standard input')

const body = {
  model: o.model,
  messages: [
    { role: 'system', content: o.system },
    { role: 'user', content: task },
  ],
  ...(o.effort ? { reasoning_effort: o.effort } : {}),
  // A limit on output tokens, reasoning included, for arms that must get the same one.
  ...(o['max-tokens'] ? { max_completion_tokens: Number(o['max-tokens']) } : {}),
}

const base = o['base-url'].replace(/\/$/, '')
const attempts = Math.max(1, Number(o.attempts) || 1)
const auth = key ? { authorization: `Bearer ${key}` } : {}

/**
 * One HTTP request with retries for rate limits and server errors. An empty
 * account also answers 429; that does not pass, so it fails at once.
 */
async function http(method, path, { json, form, raw = false } = {}) {
  const url = `${base}${path}`
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    let status
    let retryAfter
    let text
    try {
      const response = await fetch(url, {
        method,
        headers: { ...(json ? { 'content-type': 'application/json' } : {}), ...auth },
        body: json ? JSON.stringify(json) : form,
        signal: AbortSignal.timeout(Number(o.timeout) * 1000),
      })
      status = response.status
      retryAfter = response.headers.get('retry-after')
      // The body is read inside the try: it can time out or break off too.
      text = await response.text()
    } catch (error) {
      if (attempt === attempts) fail(`request failed: ${error.message}`)
      await wait(attempt)
      continue
    }
    if (status >= 200 && status < 300) {
      if (raw) return text
      try {
        return JSON.parse(text)
      } catch {
        // A gateway can answer 200 with an HTML page. Treat it like a server error.
        status = 502
      }
    }
    if (status === 429 && /insufficient_quota|no credits remaining/i.test(text)) fail(`the account has no credits left (${url}). Add credits, then run again.`)
    // Rate limits and server errors may pass. Anything else will not.
    if ((status === 429 || status >= 500) && attempt < attempts) {
      await wait(attempt, retryAfter)
      continue
    }
    fail(`HTTP ${status} from ${url}: ${text.slice(0, 500)}`)
  }
}

function wait(attempt, retryAfter) {
  // A server may ask for a long pause. More than a minute is not waited for.
  const seconds = Math.min(60, Number(retryAfter) > 0 ? Number(retryAfter) : 5 * 2 ** (attempt - 1))
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000))
}

/** The Batch API with a batch of one: upload, create, wait, download. */
async function viaBatch() {
  const line = JSON.stringify({ custom_id: 'fm-1', method: 'POST', url: '/v1/chat/completions', body })
  const form = new FormData()
  form.append('purpose', 'batch')
  form.append('file', new Blob([`${line}\n`], { type: 'application/jsonl' }), 'request.jsonl')
  const file = await http('POST', '/files', { form })
  let batch = await http('POST', '/batches', { json: { input_file_id: file.id, endpoint: '/v1/chat/completions', completion_window: '24h' } })
  const deadline = Date.now() + Number(o['batch-hours']) * 3600 * 1000
  while (!['completed', 'failed', 'expired', 'cancelled'].includes(batch.status)) {
    if (Date.now() > deadline) fail(`batch ${batch.id} is still ${batch.status} after ${o['batch-hours']} hours`)
    await new Promise((resolve) => setTimeout(resolve, Number(o.poll) * 1000))
    batch = await http('GET', `/batches/${batch.id}`)
  }
  if (batch.status !== 'completed' || !batch.output_file_id) {
    const errors = batch.error_file_id ? await http('GET', `/files/${batch.error_file_id}/content`, { raw: true }) : JSON.stringify(batch.errors ?? {})
    fail(`batch ${batch.id} ended as ${batch.status}: ${errors.slice(0, 500)}`)
  }
  const output = JSON.parse((await http('GET', `/files/${batch.output_file_id}/content`, { raw: true })).trim().split('\n')[0])
  if (output.response?.status_code !== 200) fail(`batch ${batch.id}: the request answered ${output.response?.status_code}: ${JSON.stringify(output.response?.body ?? output.error).slice(0, 500)}`)
  return output.response.body
}

const data = o.batch ? await viaBatch() : await http('POST', '/chat/completions', { json: body })

// Only text parts count. Reasoning parts could contain brackets that break the answer.
const content = data?.choices?.[0]?.message?.content
let result = Array.isArray(content)
  ? content.filter((part) => part?.type === undefined || part.type === 'text').map((part) => part?.text ?? '').join('')
  : content
if (typeof result !== 'string') {
  // The tokens were still used and paid for. Report them with an empty answer,
  // so that run.mjs counts them and asks once more.
  console.error(`chat.mjs: the answer has no text: ${JSON.stringify(data).slice(0, 500)}`)
  result = ''
}

const u = data.usage ?? {}
const cached = u.prompt_tokens_details?.cached_tokens ?? 0
const usage = {
  input_tokens: Math.max(0, (u.prompt_tokens ?? 0) - cached),
  cache_read_input_tokens: cached,
  output_tokens: u.completion_tokens ?? 0,
}
const [priceIn, priceCached = priceIn, priceOut] = prices
const cost =
  priceIn === undefined || priceOut === undefined
    ? null
    : (usage.input_tokens * priceIn + cached * priceCached + usage.output_tokens * priceOut) / 1e6

console.log(JSON.stringify({ result, usage, total_cost_usd: cost, model: data.model ?? o.model, ...(o.batch ? { batch: true } : {}) }))
