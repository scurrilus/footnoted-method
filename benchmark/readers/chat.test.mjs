import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const reader = fileURLToPath(new URL('chat.mjs', import.meta.url))
const KEY = 'test-key-that-must-not-leak'
let server
let base
let replies = []
let seen = []

// A stand-in for an OpenAI-compatible API. Each request takes the next reply.
before(async () => {
  server = createServer((req, res) => {
    let body = ''
    req.on('data', (d) => (body += d))
    req.on('end', () => {
      seen.push({ url: req.url, auth: req.headers.authorization, body: JSON.parse(body) })
      const { status = 200, headers = {}, json, raw } = replies.shift()
      res.writeHead(status, { 'content-type': raw ? 'text/html' : 'application/json', ...headers })
      res.end(raw ?? JSON.stringify(json))
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${server.address().port}/v1/`
})
after(() => server.close())

function read(args, { input = 'the task', env = { TEST_KEY: KEY } } = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [reader, '--base-url', base, '--key-env', 'TEST_KEY', ...args], {
      env: { PATH: process.env.PATH, ...env },
    })
    let out = ''
    let err = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (err += d))
    child.on('close', (code) => resolve({ code, out, err }))
    child.stdin.end(input)
  })
}

const answer = (content, usage) => ({ json: { model: 'm-1', choices: [{ message: { content } }], usage } })

test('prints the answer, tokens and cost in the format run.mjs reads', async () => {
  replies = [answer('[{"id":"a"}]', { prompt_tokens: 1000, completion_tokens: 200, prompt_tokens_details: { cached_tokens: 400 } })]
  seen = []
  const r = await read(['--model', 'm', '--effort', 'low', '--price-in', '2', '--price-cached', '0.5', '--price-out', '10'])
  assert.equal(r.code, 0, r.err)
  const out = JSON.parse(r.out)
  assert.equal(out.result, '[{"id":"a"}]')
  assert.deepEqual(out.usage, { input_tokens: 600, cache_read_input_tokens: 400, output_tokens: 200 })
  assert.ok(Math.abs(out.total_cost_usd - (600 * 2 + 400 * 0.5 + 200 * 10) / 1e6) < 1e-12)
  assert.equal(seen[0].url, '/v1/chat/completions')
  assert.equal(seen[0].auth, `Bearer ${KEY}`)
  assert.equal(seen[0].body.reasoning_effort, 'low')
  assert.deepEqual(seen[0].body.messages.map((m) => m.role), ['system', 'user'])
  assert.equal(seen[0].body.messages[1].content, 'the task')
})

test('--max-tokens limits the output, and without it no limit is sent', async () => {
  replies = [answer('x', {}), answer('x', {})]
  seen = []
  await read(['--model', 'm', '--max-tokens', '4000'])
  await read(['--model', 'm'])
  assert.equal(seen[0].body.max_completion_tokens, 4000)
  assert.equal('max_completion_tokens' in seen[1].body, false)
})

test('the cost is null without prices', async () => {
  replies = [answer('x', { prompt_tokens: 10, completion_tokens: 2 })]
  const r = await read(['--model', 'm'])
  assert.equal(JSON.parse(r.out).total_cost_usd, null)
})

test('a rate limit is tried again', async () => {
  replies = [{ status: 429, headers: { 'retry-after': '0.01' }, json: { error: 'slow down' } }, answer('ok', {})]
  const r = await read(['--model', 'm'])
  assert.equal(r.code, 0, r.err)
  assert.equal(JSON.parse(r.out).result, 'ok')
})

test('an HTML page with status 200 is tried again', async () => {
  replies = [{ raw: '<html>Bad gateway</html>', headers: { 'retry-after': '0.01' } }, answer('ok', {})]
  const r = await read(['--model', 'm'])
  assert.equal(r.code, 0, r.err)
  assert.equal(JSON.parse(r.out).result, 'ok')
})

test('an answer without text still reports its tokens', async () => {
  replies = [answer(null, { prompt_tokens: 50, completion_tokens: 7 })]
  const r = await read(['--model', 'm', '--price-in', '1', '--price-out', '1'])
  assert.equal(r.code, 0)
  const out = JSON.parse(r.out)
  assert.equal(out.result, '')
  assert.equal(out.usage.output_tokens, 7)
  assert.match(r.err, /no text/)
})

test('only text parts of a content array count', async () => {
  replies = [answer([{ type: 'reasoning', text: 'maybe [x]' }, { type: 'text', text: '[1]' }], {})]
  const r = await read(['--model', 'm'])
  assert.equal(JSON.parse(r.out).result, '[1]')
})

test('an empty --key-env= sends no key', async () => {
  replies = [answer('ok', {})]
  seen = []
  const r = await read(['--model', 'm', '--key-env='], { env: {} })
  assert.equal(r.code, 0, r.err)
  assert.equal(seen[0].auth, undefined)
})

test('a refused key fails with exit code 1 and does not print the key', async () => {
  replies = [{ status: 401, json: { error: { message: 'invalid key' } } }]
  const r = await read(['--model', 'm'])
  assert.equal(r.code, 1)
  assert.equal(r.out, '')
  assert.match(r.err, /HTTP 401/)
  assert.ok(!r.err.includes(KEY))
})

test('a missing key or model fails before any request', async () => {
  seen = []
  const noKey = await read(['--model', 'm'], { env: {} })
  assert.equal(noKey.code, 1)
  assert.match(noKey.err, /TEST_KEY is not set/)
  const noModel = await read([])
  assert.equal(noModel.code, 1)
  const onePrice = await read(['--model', 'm', '--price-in', '1'])
  assert.equal(onePrice.code, 1)
  assert.match(onePrice.err, /both --price-in and --price-out/)
  assert.equal(seen.length, 0)
})
