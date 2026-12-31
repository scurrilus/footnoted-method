import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const reader = fileURLToPath(new URL('chat.mjs', import.meta.url))
let server
let base
let seen = []
let mode = 'ok'

// A stand-in for the Files and Batches endpoints of OpenAI.
before(async () => {
  server = createServer((req, res) => {
    let body = ''
    req.on('data', (d) => (body += d))
    req.on('end', () => {
      seen.push({ method: req.method, url: req.url, body })
      const json = (status, data) => {
        res.writeHead(status, { 'content-type': 'application/json' })
        res.end(JSON.stringify(data))
      }
      if (mode === 'empty') return json(429, { error: { code: 'insufficient_quota', message: 'You have no credits remaining.' } })
      if (req.url === '/v1/files' && req.method === 'POST') return json(200, { id: 'file-in' })
      if (req.url === '/v1/batches' && req.method === 'POST') return json(200, { id: 'batch-1', status: 'validating' })
      if (req.url === '/v1/batches/batch-1') {
        const polls = seen.filter((s) => s.url === '/v1/batches/batch-1').length
        if (polls < 2) return json(200, { id: 'batch-1', status: 'in_progress' })
        return mode === 'failed'
          ? json(200, { id: 'batch-1', status: 'failed', error_file_id: 'file-err' })
          : json(200, { id: 'batch-1', status: 'completed', output_file_id: 'file-out' })
      }
      if (req.url === '/v1/files/file-out/content') {
        const completion = { model: 'm', choices: [{ message: { content: '[{"id":"a","verdict":"fully"}]' } }], usage: { prompt_tokens: 1000, completion_tokens: 200 } }
        res.end(`${JSON.stringify({ custom_id: 'fm-1', response: { status_code: 200, body: completion } })}\n`)
        return
      }
      if (req.url === '/v1/files/file-err/content') return res.end('{"error":"model not found"}\n')
      json(404, {})
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${server.address().port}/v1/`
})
after(() => server.close())

function read(args) {
  seen = []
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [reader, '--base-url', base, '--key-env', 'TEST_KEY', '--model', 'm', ...args], {
      env: { PATH: process.env.PATH, TEST_KEY: 'k' },
    })
    let out = ''
    let err = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (err += d))
    child.on('close', (code) => resolve({ code, out, err }))
    child.stdin.end('the task')
  })
}

test('a batch of one is uploaded, waited for and read', async () => {
  mode = 'ok'
  const { code, out } = await read(['--batch', '--poll', '0', '--price-in', '1', '--price-out', '6'])
  assert.equal(code, 0)
  const answer = JSON.parse(out)
  assert.equal(answer.result, '[{"id":"a","verdict":"fully"}]')
  assert.equal(answer.batch, true)
  assert.equal(answer.total_cost_usd, (1000 * 1 + 200 * 6) / 1e6)
  const upload = seen.find((s) => s.url === '/v1/files')
  assert.match(upload.body, /"url":"\/v1\/chat\/completions"/)
  assert.match(upload.body, /name="purpose"\r\n\r\nbatch/)
  assert.ok(upload.body.includes('the task'))
  assert.equal(seen.filter((s) => s.url === '/v1/batches/batch-1').length, 2)
})

test('a failed batch reports its error file', async () => {
  mode = 'failed'
  const { code, err } = await read(['--batch', '--poll', '0'])
  assert.equal(code, 1)
  assert.match(err, /ended as failed: \{"error":"model not found"\}/)
})

test('an account without credits fails at once instead of retrying', async () => {
  mode = 'empty'
  const { code, err } = await read(['--attempts', '3'])
  assert.equal(code, 1)
  assert.match(err, /no credits left/)
  assert.equal(seen.length, 1)
})
