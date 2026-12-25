// Checks that every rule is complete and that the index matches the files.
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'method')
const SECTIONS = ['Rule', 'Why', 'Example', 'Counterexample', 'Check', 'Evidence so far']
const CHECKS = ['machine', 'judgement', 'both']
const errors = []

const files = readdirSync(dir).filter((f) => /^FM-\d+\.md$/.test(f)).sort()
if (files.length === 0) errors.push('no rules found')

const index = new Map()
for (const m of readFileSync(join(dir, 'README.md'), 'utf8').matchAll(
  /^\| \[(FM-\d+)\]\((FM-\d+)\.md\) \| (.+?) \| (\w+) \|$/gm,
)) {
  if (m[1] !== m[2]) errors.push(`index: ${m[1]} links to ${m[2]}`)
  if (index.has(m[1])) errors.push(`index: ${m[1]} is listed twice`)
  index.set(m[1], { title: m[3], check: m[4] })
}

for (const file of files) {
  const id = file.slice(0, -3)
  const text = readFileSync(join(dir, file), 'utf8')
  const fail = (message) => errors.push(`${id}: ${message}`)
  const meta = Object.fromEntries(
    [...(/^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? '').matchAll(/^(\w+): (.+)$/gm)].map((m) => [m[1], m[2].replace(/^'(.*)'$/, '$1')]),
  )
  if (meta.id !== id) fail('id does not match the file name')
  if (!CHECKS.includes(meta.check)) fail(`check must be one of ${CHECKS.join(', ')}`)
  if (!text.includes(`\n# ${id}: ${meta.title}\n`)) fail('heading does not match the title')

  const sections = new Map(
    text.split(/^## /m).slice(1).map((part) => {
      const [name, ...rest] = part.split('\n')
      return [name.trim(), rest.join('\n').trim()]
    }),
  )
  for (const name of SECTIONS) if (!sections.get(name)) fail(`section "${name}" is missing or empty`)
  const how = sections.get('Check') ?? ''
  for (const part of ['**Machine:**', '**Judgement:**']) if (!how.includes(part)) fail(`"Check" lacks ${part}`)

  for (const [, target] of text.matchAll(/\]\(([^)#:]+)\)/g)) {
    if (!existsSync(join(dir, target))) fail(`link to missing file ${target}`)
  }

  const listed = index.get(id)
  if (!listed) fail('not listed in the index')
  else if (listed.title !== meta.title || listed.check !== meta.check) fail('index shows a different title or check')
}
for (const id of index.keys()) if (!files.includes(`${id}.md`)) errors.push(`index: ${id} has no file`)

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`${files.length} rules complete`)
