#!/usr/bin/env node
// footnoted: checks a sourced text against the machine part of the rules.
//
//   node tool/cli.mjs check FILE.md|FILE.json [--fetch] [--json]
//   node tool/cli.mjs convert FILE.md [--out FILE.json] [--list]
//   node tool/cli.mjs review FILE.json --command 'COMMAND' --checker LABEL [--out FILE.json]
//
// Exit codes: 0 no violation, 1 violations found, 2 the file or the call is wrong.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { batches, instructions, parseAnswer, visible } from '../benchmark/lib.mjs'
import { callCommand, pool, unwrap } from '../benchmark/command.mjs'
import { JUDGEMENT_ONLY, RULES, check, checkSummary } from './checks.mjs'
import { parse } from './markdown.mjs'
import { fetchNotes, fetchPage } from './fetch.mjs'
import { contextBefore, htmlToText } from './quote.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    fetch: { type: 'boolean', default: false },
    json: { type: 'boolean', default: false },
    list: { type: 'boolean', default: false },
    out: { type: 'string' },
    command: { type: 'string' },
    checker: { type: 'string' },
    size: { type: 'string', default: '20' },
    parallel: { type: 'string', default: '4' },
    help: { type: 'boolean', short: 'h', default: false },
  },
})
const [cmd, file] = positionals
const usage = () => {
  console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 8).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'))
  process.exit(2)
}
if (o.help || !cmd || !file) usage()
if (!existsSync(file)) {
  console.error(`${file} does not exist`)
  process.exit(2)
}

function load(path) {
  const text = readFileSync(path, 'utf8')
  if (path.endsWith('.json')) return { result: JSON.parse(text), errors: [], warnings: [] }
  return parse(text)
}

/**
 * Page texts for the quote check: stored snapshots, and with --fetch the pages
 * themselves. Every fetch is recorded in `fetched`, with its date and response.
 */
const fetched = []
async function pages(result, base) {
  const out = new Map()
  const robots = new Map()
  for (const s of result.sources ?? []) {
    if (s.snapshot) {
      const path = resolve(base, s.snapshot)
      if (existsSync(path)) {
        const raw = readFileSync(path, 'utf8')
        out.set(s.id, /<html|<body|<p[\s>]/i.test(raw) ? htmlToText(raw) : raw)
        continue
      }
      console.error(`${s.id}: snapshot ${s.snapshot} not found`)
    }
    if (o.fetch && s.url) {
      const { text, ...r } = await fetchPage(s.url, { robots })
      fetched.push({ source: s.id, ...r })
      if (text !== undefined) out.set(s.id, text)
    }
  }
  return out
}

const { result, errors, warnings } = load(file)
if (errors.length > 0) {
  console.error(`${file} could not be read completely:\n- ${errors.join('\n- ')}`)
  process.exit(2)
}

if (cmd === 'convert') {
  if (o.list) {
    for (const s of result.sentences) console.log(`${s.id}\t${s.kind}${s.core ? ', core' : ''}\t${s.text}`)
  } else {
    const json = `${JSON.stringify(result, null, 2)}\n`
    if (o.out) writeFileSync(o.out, json)
    else process.stdout.write(json)
  }
} else if (cmd === 'check') {
  const page = await pages(result, dirname(resolve(file)))
  const notes = [...warnings, ...fetched.flatMap((r) => fetchNotes(r.source, r))]
  const schema = JSON.parse(readFileSync(new URL('../schema/result.schema.json', import.meta.url), 'utf8'))
  const findings = check(result, { pages: page, notes, schema })
  const count = (status) => findings.filter((f) => f.status === status).length
  const summary = checkSummary(result)
  if (o.json) {
    console.log(JSON.stringify({ file, findings, summary, ...(o.fetch ? { fetched } : {}) }, null, 2))
  } else {
    console.log(`${file}: ${count('violation')} violations, ${count('warning')} warnings, ${count('judgement')} need judgement\n`)
    for (const status of ['violation', 'warning', 'judgement']) {
      for (const f of findings.filter((x) => x.status === status)) console.log(`${f.rule.padEnd(6)} ${status.padEnd(9)} ${f.where}: ${f.message}`)
    }
    const flagged = new Set(findings.filter((f) => f.status !== 'judgement').map((f) => f.rule))
    const machine = RULES.filter((r) => !(r in JUDGEMENT_ONLY))
    console.log(`\nNo machine-visible violation: ${machine.filter((r) => !flagged.has(r)).join(', ') || 'none'}`)
    console.log(`Only judgement can check: ${Object.keys(JUDGEMENT_ONLY).join(', ')}`)
    console.log(`Second check by: ${summary.checkers.join(', ') || 'nobody'}. Sentences changed: ${summary.changed}, removed: ${summary.removed}`)
    if (fetched.length) {
      console.log('\nFetched (FM-14):')
      for (const r of fetched) console.log(`${r.source} ${r.date} ${r.refused ? 'refused by robots.txt' : r.error ? `no response: ${r.error}` : r.status} ${r.url}${r.final_url && r.final_url !== r.url ? ` -> ${r.final_url}` : ''}`)
    }
    console.log('A passed machine check never means that a statement is true.')
  }
  process.exitCode = count('violation') > 0 ? 1 : 0
} else if (cmd === 'review') {
  if (!file.endsWith('.json')) {
    console.error('review works on the JSON form. Run `convert` first.')
    process.exit(2)
  }
  if (!o.command || !o.checker) {
    console.error('--command and --checker are required. --checker names who checks, for example "model:gpt-5.5 medium".')
    process.exit(2)
  }
  const page = await pages(result, dirname(resolve(file)))
  // The source as FM-15 describes it: title, publisher, place and date.
  const describe = new Map((result.sources ?? []).map((s) => [s.id, [s.title, s.publisher, s.url ?? s.place, s.date].filter(Boolean).join(', ')]))
  const byId = new Map(result.sentences.map((s) => [s.id, s]))
  // A conclusion is checked against the quotes of the sentences it rests on (FM-01).
  const refsOf = (s) => (s.kind === 'conclusion' ? (s.rests_on ?? []).flatMap((id) => byId.get(id)?.refs ?? []) : (s.refs ?? []))
  const due = result.sentences.filter((s) => {
    if (s.kind === 'no-claim' || refsOf(s).length === 0) return false
    const last = (result.checks ?? []).filter((c) => c.sentence === s.id).at(-1)
    return !last || last.checked_text !== s.text
  })
  if (due.length === 0) {
    console.log('Every sentence with a claim has been checked in its current wording.')
    process.exit(0)
  }
  // What the checker gets (FM-15): the sentence, the quote, the text around the
  // quote and the source. Not the writer's notes or reasons.
  const cases = due.map((s) => ({
    id: s.id,
    title: [...new Set(refsOf(s).map((r) => describe.get(r.source) ?? r.source))].join(' / '),
    context: refsOf(s).map((r) => (page.has(r.source) ? contextBefore(r.quote, page.get(r.source)) : '')).filter(Boolean).join('\n\n'),
    passage: refsOf(s).map((r) => r.quote).join('\n\n[next quote]\n\n'),
    statement: s.text,
  }))
  const text = instructions({ rules: true })
  const answers = (
    await pool(batches(cases, Number(o.size), 1), Number(o.parallel), async (batch) => {
      const { out, code } = await callCommand(o.command, `${text}\n## Cases\n\n${JSON.stringify(batch.map(visible), null, 1)}\n`)
      if (code !== 0) console.error(`the command exited with code ${code}`)
      return parseAnswer(unwrap(out).answer, batch.map((c) => c.id)).answers
    })
  ).flat()
  const given = new Map(answers.map((a) => [a.id, a]))
  result.checks ??= []
  for (const s of due) {
    const a = given.get(s.id)
    if (!a) continue
    const round = Math.max(0, ...result.checks.filter((c) => c.sentence === s.id).map((c) => c.round ?? 0)) + 1
    result.checks.push({
      sentence: s.id, round, checker: o.checker, separate: true, verdict: a.verdict,
      ...(a.verdict === 'fully' ? { action: 'keep' } : { reason: a.reason }),
      checked_text: s.text,
    })
  }
  writeFileSync(o.out ?? file, `${JSON.stringify(result, null, 2)}\n`)
  const objected = answers.filter((a) => a.verdict !== 'fully')
  console.log(`${answers.length} of ${due.length} sentences checked, ${objected.length} objected to, ${due.length - answers.length} unanswered`)
  for (const a of objected) console.log(`${a.id} ${a.verdict}: ${a.reason}`)
  process.exitCode = due.length > answers.length ? 1 : 0
} else usage()
