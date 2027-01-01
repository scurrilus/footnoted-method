import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { seal, unseal } from './seal.mjs'

const script = fileURLToPath(new URL('./seal.mjs', import.meta.url))
const sha = (s) => createHash('sha256').update(s).digest('hex')

test('a sealed file opens only with its key and keeps its hash', () => {
  const key = randomBytes(32)
  const plain = Buffer.from('{"id":"F-1","statement":"secret"}\n')
  const sealed = seal(plain, key)
  assert.ok(!Buffer.from(sealed.data, 'base64').includes('secret'))
  assert.deepEqual(unseal(sealed, key), plain)
  assert.throws(() => unseal(sealed, randomBytes(32)))
  assert.throws(() => unseal({ ...sealed, data: Buffer.from('tampered').toString('base64') }, key))
})

test('seal and unseal check the committed hash and never overwrite', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fm-seal-'))
  const base = join(dir, 'natural-x-1')
  const plain = '{"id":"F-1"}\n'
  writeFileSync(`${base}-holdout.local.jsonl`, plain)
  writeFileSync(`${base}-holdout.sha256`, `${sha(plain)}  natural-x-1-holdout.local.jsonl\n`)
  const env = { ...process.env, FM_SEAL_KEY: randomBytes(32).toString('base64') }
  const run = (...args) => spawnSync('node', [script, ...args], { env, encoding: 'utf8' })

  assert.equal(run('seal', base).status, 0)
  rmSync(`${base}-holdout.local.jsonl`)
  assert.equal(run('unseal', base).status, 0)
  assert.equal(readFileSync(`${base}-holdout.local.jsonl`, 'utf8'), plain)

  writeFileSync(`${base}-holdout.local.jsonl`, '{"id":"changed"}\n')
  assert.match(run('unseal', base).stderr, /exists and differs/)
  assert.match(run('seal', base).stderr, /does not match its committed hash/)
  const wrong = spawnSync('node', [script, 'unseal', base], { env: { ...env, FM_SEAL_KEY: randomBytes(32).toString('base64') }, encoding: 'utf8' })
  assert.match(wrong.stderr, /Wrong key/)
})
