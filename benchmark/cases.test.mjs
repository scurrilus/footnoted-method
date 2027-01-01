import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { test } from 'node:test'
import { ROOT, readJsonl } from './lib.mjs'

// Case files made by the forge: NAME.jsonl (solved) and NAME-borderline.jsonl (for people).
const dir = `${ROOT}/benchmark/cases`
const files = readdirSync(dir).filter((f) => /^natural-[a-z0-9-]+\.jsonl$/.test(f))

for (const file of files) {
  const borderline = file.endsWith('-borderline.jsonl')
  test(`${file} is complete`, () => {
    const cases = readJsonl(`${dir}/${file}`)
    assert.ok(cases.length > 0)
    assert.equal(new Set(cases.map((c) => c.id)).size, cases.length, 'ids are unique')
    const licenses = new Set(cases.map((c) => c.license))
    for (const c of cases) {
      for (const field of ['id', 'title', 'passage', 'statement', 'origin', 'lang', 'license', 'url', 'accessed']) assert.ok(c[field], `${c.id}: ${field} is missing`)
      if (borderline) assert.equal(c.supported, null, `${c.id}: a borderline case has no solution`)
      else {
        assert.equal(typeof c.supported, 'boolean', c.id)
        assert.equal(c.supported, c.kind === 'none', `${c.id}: kind and solution agree`)
        assert.ok(c.panel.length >= 3 && c.panel.every((p) => (p.verdict === 'fully') === c.supported), `${c.id}: the panel was unanimous`)
      }
    }
    if (!borderline) {
      // A planted case is kept only with its sound partner.
      const byPair = new Map()
      for (const c of cases) if (c.pair) byPair.set(c.pair, [...(byPair.get(c.pair) ?? []), c])
      for (const [pair, group] of byPair) {
        assert.ok(group.some((c) => c.supported) && group.some((c) => !c.supported), `pair ${pair} has a sound and a faulty case`)
      }
      for (const c of cases.filter((x) => x.origin === 'planted')) assert.equal(c.screen?.verdict, 'fully', `${c.id}: kept because the screening reader missed it`)
    }
    assert.ok(licenses.size <= 2, `${file}: one family of licenses per file`)
  })
}
