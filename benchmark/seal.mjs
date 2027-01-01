// Keeps the sealed holdouts in the repository without anyone being able to read them.
//
//   node benchmark/seal.mjs new-key                    make a key and store it in the macOS keychain
//   node benchmark/seal.mjs seal   benchmark/cases/NAME  NAME-holdout.local.jsonl → NAME-holdout.sealed.json
//   node benchmark/seal.mjs unseal benchmark/cases/NAME  NAME-holdout.sealed.json → NAME-holdout.local.jsonl
//
// The key is 32 random bytes, written as base64. It is read from the environment
// variable FM_SEAL_KEY, or else from the macOS keychain (entry
// "footnoted-holdout-key"). It is never printed. Keep a second copy of it in a
// password manager: without the key, the sealed files cannot be read by anyone.
//
// Both directions check the file against the hash committed in
// NAME-holdout.sha256, so a sealed file is the one whose hash was published.
import { execFileSync } from 'node:child_process'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

const KEYCHAIN = ['-a', 'footnoted', '-s', 'footnoted-holdout-key']
const FORMAT = 'footnoted-sealed-1'
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')
const fail = (message) => {
  console.error(`seal.mjs: ${message}`)
  process.exit(1)
}

export function seal(plain, key) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const data = Buffer.concat([cipher.update(plain), cipher.final()])
  return { format: FORMAT, cipher: 'aes-256-gcm', sha256: sha256(plain), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') }
}

export function unseal(sealed, key) {
  if (sealed.format !== FORMAT) throw new Error(`unknown format ${sealed.format}`)
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(sealed.iv, 'base64'))
  decipher.setAuthTag(Buffer.from(sealed.tag, 'base64'))
  const plain = Buffer.concat([decipher.update(Buffer.from(sealed.data, 'base64')), decipher.final()])
  if (sha256(plain) !== sealed.sha256) throw new Error('the content does not match its hash')
  return plain
}

function key() {
  let text = process.env.FM_SEAL_KEY
  if (!text) {
    try {
      text = execFileSync('security', ['find-generic-password', ...KEYCHAIN, '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    } catch {
      fail('no key: set FM_SEAL_KEY or run "node benchmark/seal.mjs new-key" on macOS')
    }
  }
  const buf = Buffer.from(text, 'base64')
  if (buf.length !== 32) fail('the key must be 32 bytes, written as base64')
  return buf
}

/** The hash committed next to the holdout. */
function committedHash(base) {
  const path = `${base}-holdout.sha256`
  if (!existsSync(path)) fail(`${path} is missing; a holdout is only sealed once its hash is committed`)
  return readFileSync(path, 'utf8').split(/\s+/)[0]
}

if (process.argv[1] && import.meta.url.endsWith(basename(process.argv[1]))) {
  const [cmd, target] = process.argv.slice(2)
  const base = target?.replace(/(-holdout)?(\.local\.jsonl|\.sealed\.json|\.jsonl)?$/, '')
  if (cmd === 'new-key') {
    try {
      execFileSync('security', ['find-generic-password', ...KEYCHAIN], { stdio: 'ignore' })
      fail('a key is already in the keychain; it is never replaced, because sealed files depend on it')
    } catch (e) {
      if (e.status === undefined) throw e
    }
    const k = randomBytes(32).toString('base64')
    execFileSync('security', ['add-generic-password', ...KEYCHAIN, '-l', 'Footnoted holdout key', '-w', k], { stdio: 'ignore' })
    console.log('A new key is in the keychain as "footnoted-holdout-key". Copy it into a password manager as well.')
  } else if (cmd === 'seal' && base) {
    const plainPath = `${base}-holdout.local.jsonl`
    if (!existsSync(plainPath)) fail(`${plainPath} does not exist`)
    const plain = readFileSync(plainPath)
    if (sha256(plain) !== committedHash(base)) fail(`${plainPath} does not match its committed hash`)
    writeFileSync(`${base}-holdout.sealed.json`, `${JSON.stringify(seal(plain, key()), null, 1)}\n`)
    console.log(`sealed ${plainPath} → ${base}-holdout.sealed.json`)
  } else if (cmd === 'unseal' && base) {
    const sealedPath = `${base}-holdout.sealed.json`
    const plainPath = `${base}-holdout.local.jsonl`
    let plain
    try {
      plain = unseal(JSON.parse(readFileSync(sealedPath, 'utf8')), key())
    } catch (e) {
      fail(`${sealedPath} could not be opened: ${e.message}. Wrong key?`)
    }
    if (sha256(plain) !== committedHash(base)) fail(`${sealedPath} does not match the committed hash`)
    if (existsSync(plainPath) && sha256(readFileSync(plainPath)) !== sha256(plain)) fail(`${plainPath} exists and differs; it is not overwritten`)
    writeFileSync(plainPath, plain)
    console.log(`unsealed ${sealedPath} → ${plainPath}, hash checked`)
  } else {
    console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 5).join('\n'))
    process.exit(2)
  }
}
