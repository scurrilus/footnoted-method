// The case forge: makes benchmark cases from texts that models write with openly
// licensed sources, so that the errors are ones that happen while writing and the
// passages may still be published. See benchmark/forge/README.md.
//
//   node benchmark/forge/forge.mjs STEP [options]
//
// Steps, in order:
//   topics   --command C [--count 20] [--lang en]       models propose topics and pages
//   fetch    [--delay 1000]                              open the pages, keep their text
//   write    --command C --label L [--rules]              models write sourced texts
//   extract                                              one candidate per sentence
//   panel    --judge 'LABEL=COMMAND' ... [--in F --out F] several judges, blind
//   triage   [--in F] [--min 3]                           unanimous → decided, else → people
//   plant    --command C [--count 3]                      subtle errors from sound cases
//   screen   --command C --label L [--screen-size 20]     a reader without rules
//   freeze   --name NAME [--family us-gov] [--holdout 0.3] write the case files
//   status                                               what the work folder holds and cost
//
// --budget USD stops a step before a call once the recorded costs reach it.
//
// Every step that calls a model takes a command like run.mjs: the task on standard
// input, the answer on standard output. All steps write into --work
// (default benchmark/forge/work, not committed). Steps never overwrite results;
// they add what is missing, so a step can be run again after a failure.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { contextBefore, findQuote, htmlToText, normalize } from '../../tool/quote.mjs'
import { callCommand, extractJson, pool, unwrap } from '../command.mjs'
import { ROOT, instructions, parseAnswer, readJsonl, visible } from '../lib.mjs'
import { allowed, closestPassage, groupBatches, pageTitle, parseJudgements, publicCase, robotsAllow, shortHash, splitHoldout, triage } from './lib.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    work: { type: 'string', default: join(ROOT, 'benchmark/forge/work') },
    allow: { type: 'string', default: join(ROOT, 'benchmark/forge/sources.allow.json') },
    command: { type: 'string' },
    label: { type: 'string' },
    judge: { type: 'string', multiple: true },
    in: { type: 'string' },
    out: { type: 'string' },
    count: { type: 'string' },
    lang: { type: 'string', default: 'en' },
    rules: { type: 'boolean', default: false },
    delay: { type: 'string', default: '1000' },
    min: { type: 'string', default: '3' },
    size: { type: 'string', default: '15' },
    parallel: { type: 'string', default: '4' },
    'max-chars': { type: 'string', default: '12000' },
    name: { type: 'string' },
    family: { type: 'string' },
    holdout: { type: 'string', default: '0.3' },
    seed: { type: 'string', default: '1' },
    'cases-dir': { type: 'string', default: join(ROOT, 'benchmark/cases') },
    budget: { type: 'string' },
    'screen-size': { type: 'string', default: '20' },
  },
})
const step = positionals[0]
const W = (...p) => join(o.work, ...p)
mkdirSync(W('pages'), { recursive: true })
const allow = JSON.parse(readFileSync(o.allow, 'utf8'))
const prompt = (name, values) =>
  readFileSync(join(ROOT, 'benchmark/forge/prompts', `${name}.md`), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => values[k] ?? '')
const load = (path) => (existsSync(path) ? readJsonl(path) : [])
const save = (path, rows) => writeFileSync(path, rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''))
const need = (...names) => {
  const missing = names.filter((n) => !o[n] || (Array.isArray(o[n]) && o[n].length === 0))
  if (missing.length) fail(`${step} needs ${missing.map((n) => `--${n}`).join(', ')}`)
}
function fail(message) {
  console.error(message)
  process.exit(2)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let failedCalls = 0

// Every call is recorded with its cost in work/costs.jsonl. With --budget, no call
// starts once the recorded costs reach it. Calls that run in parallel can still
// go over it by the cost of those calls.
const costPath = W('costs.jsonl')
const costs = load(costPath)
let spent = costs.reduce((n, c) => n + (c.cost ?? 0), 0)
const budget = o.budget === undefined ? null : Number(o.budget)
if (budget !== null && !(budget > 0)) fail('--budget must be US dollars, for example 30')

/** Calls a command, records what it cost, and returns its answer. */
async function call(command, input, label) {
  if (budget !== null && spent >= budget) fail(`the budget of ${budget} US dollars is used up (${spent.toFixed(2)} recorded). Nothing more is started.`)
  const { out, code } = await callCommand(command, input)
  if (code !== 0) {
    failedCalls += 1
    console.error(`the command exited with code ${code}`)
  }
  const { answer, cost, usage } = unwrap(out)
  spent += cost ?? 0
  const row = { at: new Date().toISOString(), step, label: label ?? o.label ?? step, cost, usage, code }
  costs.push(row)
  writeFileSync(costPath, `${JSON.stringify(row)}\n`, { flag: 'a' })
  return { answer, code }
}

/** Asks a command and returns the JSON in its answer, or null. */
async function ask(command, input, open = '[', label) {
  return extractJson((await call(command, input, label)).answer, open)
}

const steps = {
  async topics() {
    need('command')
    const path = W('topics.json')
    const known = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : []
    const hosts = allow.hosts.filter((h) => h.lang === o.lang).map((h) => `- ${h.host} (${h.license})`).join('\n')
    const answer = await ask(o.command, prompt('topics', { count: o.count ?? '20', lang: o.lang, hosts }))
    if (!Array.isArray(answer)) fail('the answer held no list of topics')
    let n = known.length
    for (const t of answer) {
      if (!t?.topic || !Array.isArray(t.questions)) continue
      n += 1
      known.push({ id: `T${String(n).padStart(3, '0')}`, topic: t.topic, lang: t.lang ?? o.lang, questions: t.questions.slice(0, 3), urls: (t.urls ?? []).filter((u) => allowed(u, allow)) })
    }
    writeFileSync(path, `${JSON.stringify(known, null, 2)}\n`)
    console.log(`${known.length} topics in ${path}. Check the topics and add or remove addresses by hand before "fetch".`)
  },

  async fetch() {
    const topics = JSON.parse(readFileSync(W('topics.json'), 'utf8'))
    const pages = load(W('pages.jsonl'))
    const done = new Set(pages.map((p) => `${p.topic} ${p.url}`))
    const robots = new Map()
    const report = { stored: 0, refused: 0, failed: 0, short: 0 }
    for (const t of topics) {
      for (const url of t.urls) {
        if (done.has(`${t.id} ${url}`)) continue
        const entry = allowed(url, allow)
        if (!entry) {
          report.refused += 1
          continue
        }
        const u = new URL(url)
        // A site's rules for automated access are respected (FM-14).
        if (!robots.has(u.origin)) {
          try {
            const r = await fetch(`${u.origin}/robots.txt`, { signal: AbortSignal.timeout(15000) })
            robots.set(u.origin, r.ok ? await r.text() : '')
          } catch {
            robots.set(u.origin, '')
          }
        }
        if (!robotsAllow(robots.get(u.origin), u.pathname)) {
          console.error(`robots.txt refuses ${url}`)
          report.refused += 1
          continue
        }
        try {
          const res = await fetch(url, { headers: { 'user-agent': 'footnoted-forge (+https://method.footnoted.net)' }, signal: AbortSignal.timeout(30000) })
          const finalEntry = allowed(res.url || url, allow)
          if (!res.ok || !finalEntry) {
            console.error(`${url}: ${res.ok ? `redirected to ${res.url}, which is not allowed` : `answered ${res.status}`}`)
            report.failed += 1
            continue
          }
          const html = await res.text()
          const text = htmlToText(html)
          if (text.length < 500) {
            report.short += 1
            continue
          }
          const id = `W-${shortHash(res.url || url)}`
          writeFileSync(W('pages', `${id}.txt`), text)
          pages.push({
            id, topic: t.id, url, final_url: res.url || url, title: pageTitle(html) || url, host: new URL(res.url || url).hostname,
            license: finalEntry.license, family: finalEntry.family, lang: finalEntry.lang, accessed: new Date().toISOString().slice(0, 10),
            sha256: shortHash(text, 64), file: `pages/${id}.txt`,
          })
          report.stored += 1
          save(W('pages.jsonl'), pages)
        } catch (e) {
          console.error(`${url}: ${e.message}`)
          report.failed += 1
        }
        await sleep(Number(o.delay))
      }
    }
    console.log(`stored ${report.stored}, refused ${report.refused}, failed ${report.failed}, too short ${report.short}; ${pages.length} pages in total`)
  },

  async write() {
    need('command', 'label')
    const topics = JSON.parse(readFileSync(W('topics.json'), 'utf8'))
    const pages = load(W('pages.jsonl'))
    const texts = load(W('texts.jsonl'))
    const done = new Set(texts.map((t) => t.id))
    const rules = o.rules ? `Apply these rules:\n\n${rulesText()}` : ''
    const jobs = []
    for (const t of topics) {
      const own = pages.filter((p) => p.topic === t.id)
      if (own.length === 0) continue
      for (const question of t.questions) {
        const id = `X-${shortHash(`${o.label}|${o.rules}|${t.id}|${question}`)}`
        if (!done.has(id)) jobs.push({ id, t, question, own })
      }
    }
    const max = Number(o['max-chars'])
    await pool(jobs, Number(o.parallel), async ({ id, t, question, own }) => {
      const list = own.map((p) => `### ${p.id}: ${p.title}\n\n${readFileSync(W(p.file), 'utf8').slice(0, max)}`).join('\n\n')
      const answer = await ask(o.command, prompt('write', { lang: t.lang, rules, question, pages: list }), '{')
      const sentences = (answer?.sentences ?? []).filter((s) => s?.text && s?.source && typeof s.quote === 'string')
      if (sentences.length === 0) {
        console.error(`${t.id}: no usable text for "${question}"`)
        return
      }
      texts.push({ id, topic: t.id, question, writer: o.label, rules: o.rules, lang: t.lang, sentences })
      save(W('texts.jsonl'), texts)
    })
    console.log(`${texts.length} texts in ${W('texts.jsonl')}`)
  },

  async extract() {
    const pages = new Map(load(W('pages.jsonl')).map((p) => [p.id, p]))
    const candidates = load(W('candidates.jsonl'))
    const known = new Set(candidates.map((c) => c.id))
    const report = { natural: 0, misquote: 0, no_page: 0, no_passage: 0 }
    for (const t of load(W('texts.jsonl'))) {
      for (const s of t.sentences) {
        const page = pages.get(s.source)
        if (!page) {
          report.no_page += 1
          continue
        }
        const text = readFileSync(W(page.file), 'utf8')
        let passage
        let origin
        if (s.quote && findQuote(s.quote, text) >= 0) {
          passage = normalize(s.quote)
          origin = 'natural'
        } else {
          // The quote is not in the page (FM-02, FM-09). The closest passage makes a case of its own.
          const best = closestPassage(s.quote || s.text, text)
          if (best.score < 0.3) {
            report.no_passage += 1
            continue
          }
          passage = best.passage
          origin = 'misquote'
        }
        // One prefix for every case: a prefix of its own for planted cases would give them away.
        const id = `F-${shortHash(`${s.text}|${passage}`)}`
        if (known.has(id)) continue
        known.add(id)
        report[origin] += 1
        candidates.push({
          id, title: page.title, context: contextBefore(passage, text), passage, statement: s.text, origin,
          lang: page.lang, license: page.license, family: page.family, url: page.final_url, accessed: page.accessed,
          text: t.id, writer: t.writer,
        })
      }
    }
    save(W('candidates.jsonl'), candidates)
    console.log(`new candidates: ${report.natural} with the quote found, ${report.misquote} with a quote that is not in the page; skipped: ${report.no_page} without page, ${report.no_passage} without any close passage`)
  },

  async panel() {
    need('judge')
    const input = o.in ?? W('candidates.jsonl')
    const output = o.out ?? W('judged.jsonl')
    const judges = o.judge.map((j) => {
      const at = j.indexOf('=')
      if (at < 1) fail(`--judge must be LABEL=COMMAND, not "${j}"`)
      return { label: j.slice(0, at), command: j.slice(at + 1) }
    })
    // Judged cases are kept; only the judgements that are missing are asked for.
    const previous = new Map(load(output).map((c) => [c.id, c]))
    const cases = load(input).map((c) => ({ ...c, panel: previous.get(c.id)?.panel ?? c.panel ?? [] }))
    const guideline = readFileSync(join(ROOT, 'benchmark/guideline.md'), 'utf8').replace(/^# .+\n/, '')
    const text = prompt('judge', { guideline })
    // Every batch is saved as soon as it is answered, so that paid judgements
    // survive a failure or the budget stop. Running the step again asks only
    // for what is missing.
    const persist = () => save(output, cases.map((c) => ({ ...c, panel: c.panel.map(({ id, ...p }) => p) })))
    for (const judge of judges) {
      const todo = cases.filter((c) => !c.panel.some((p) => p.judge === judge.label))
      let judged = 0
      const askBatch = async (batch) => {
        const list = await ask(judge.command, `${text}\n## Cases\n\n${JSON.stringify(batch.map(visible), null, 1)}\n`, '[', judge.label)
        for (const g of parseJudgements(list, batch.map((c) => c.id))) {
          const c = batch.find((x) => x.id === g.id)
          if (c.panel.some((p) => p.judge === judge.label)) continue
          const { id, ...rest } = g
          c.panel.push({ judge: judge.label, ...rest })
          judged += 1
        }
        persist()
      }
      await pool(groupBatches(todo, Number(o.size), 1), Number(o.parallel), askBatch)
      const missing = todo.filter((c) => !c.panel.some((p) => p.judge === judge.label))
      if (missing.length) await pool(groupBatches(missing, Number(o.size), 2), Number(o.parallel), askBatch)
      console.log(`${judge.label}: ${judged} of ${todo.length} cases judged`)
    }
    persist()
    console.log(`written to ${output}`)
  },

  async triage() {
    const input = o.in ?? W('judged.jsonl')
    const base = input.replace(/\.jsonl$/, '')
    const decided = []
    const borderline = []
    let pending = 0
    for (const c of load(input)) {
      const t = triage(c, Number(o.min))
      if (t.status === 'pending') pending += 1
      else if (t.status === 'borderline') borderline.push({ ...c, why: t.why })
      else decided.push({ ...c, supported: t.supported, kind: t.kind, agreement: t.agreement })
    }
    save(`${base}.decided.jsonl`, decided)
    save(`${base}.borderline.jsonl`, borderline)
    const errors = decided.filter((c) => !c.supported).length
    console.log(`decided ${decided.length} (${errors} errors, ${decided.length - errors} sound), borderline ${borderline.length}, waiting for judges ${pending}`)
    console.log(`Borderline cases go to people: ${base}.borderline.jsonl`)
  },

  async plant() {
    need('command')
    const input = o.in ?? W('judged.decided.jsonl')
    const output = o.out ?? W('planted.jsonl')
    const planted = load(output)
    const from = new Set(planted.map((p) => p.pair))
    const sound = load(input).filter((c) => c.supported === true && c.origin === 'natural' && !from.has(c.id))
    const count = o.count ?? '3'
    const results = await pool(groupBatches(sound, 10, 1), Number(o.parallel), async (batch) => {
      const list = batch.map(({ id, passage, statement }) => ({ id, passage, statement }))
      return { batch, answer: await ask(o.command, prompt('plant', { count, cases: JSON.stringify(list, null, 1) })) }
    })
    for (const { batch, answer } of results) {
      for (const a of Array.isArray(answer) ? answer : []) {
        const parent = batch.find((c) => c.id === a?.id)
        if (!parent) continue
        for (const v of (a.variants ?? []).slice(0, Number(count))) {
          if (!v?.statement || v.statement === parent.statement) continue
          const { panel, supported, kind, agreement, ...rest } = parent
          planted.push({ ...rest, id: `F-${shortHash(`${v.statement}|${parent.passage}`)}`, statement: v.statement, origin: 'planted', intended_kind: v.kind, pair: parent.id })
        }
      }
    }
    save(output, planted)
    console.log(`${planted.length} planted variants in ${output}. Next: judge them with "panel --in ${output} --out ${W('planted.judged.jsonl')}", then "triage" and "screen".`)
  },

  async screen() {
    need('command', 'label')
    // A reader without rules. Variants it accepts are hard. The model used here must
    // not be one that is tested later on these cases, see README.
    const input = o.in ?? W('planted.judged.decided.jsonl')
    const output = o.out ?? W('planted.screened.jsonl')
    // Screened cases are kept and saved after every batch, so a stopped run
    // goes on where it ended.
    const previous = new Map(load(output).filter((c) => c.screen).map((c) => [c.id, c.screen]))
    const cases = load(input).filter((c) => c.supported === false).map((c) => (previous.has(c.id) ? { ...c, screen: previous.get(c.id) } : c))
    const text = instructions({ rules: false })
    const persist = () => save(output, cases)
    const todo = cases.filter((c) => !c.screen)
    await pool(groupBatches(todo, Number(o['screen-size']), 1), Number(o.parallel), async (batch) => {
      const { answer } = await call(o.command, `${text}\n## Cases\n\n${JSON.stringify(batch.map(visible), null, 1)}\n`)
      for (const a of parseAnswer(answer, batch.map((c) => c.id)).answers) batch.find((c) => c.id === a.id).screen = { reader: o.label, verdict: a.verdict }
      persist()
    })
    persist()
    const done = cases.filter((c) => c.screen)
    console.log(`${done.length} of ${cases.length} screened, ${done.filter((c) => c.screen.verdict === 'fully').length} accepted by the reader without rules`)
  },

  async freeze() {
    need('name')
    if (!/^[a-z0-9-]+$/.test(o.name)) fail('--name may only hold a-z, 0-9 and -')
    const outPath = join(o['cases-dir'], `${o.name}.jsonl`)
    const holdPath = join(o['cases-dir'], `${o.name}-holdout.local.jsonl`)
    const borderPath = join(o['cases-dir'], `${o.name}-borderline.jsonl`)
    for (const p of [outPath, holdPath, borderPath]) if (existsSync(p)) fail(`${p} exists. Case files are never overwritten.`)
    const natural = load(o.in ?? W('judged.decided.jsonl'))
    const screened = load(W('planted.screened.jsonl'))
    const sound = new Map(natural.filter((c) => c.supported).map((c) => [c.id, c]))
    // A planted variant counts if every judge saw an error and the reader without rules did not.
    const hard = screened.filter((c) => c.supported === false && c.screen?.verdict === 'fully' && sound.has(c.pair))
    const partners = new Set(hard.map((c) => c.pair))
    let cases = [...natural.map((c) => (partners.has(c.id) ? { ...c, pair: c.id } : c)), ...hard]
    if (o.family) cases = cases.filter((c) => c.family === o.family)
    const families = [...new Set(cases.map((c) => c.family))]
    if (families.length > 1) fail(`the cases come under different licenses (${families.join(', ')}). Choose one with --family.`)
    const seen = new Set()
    cases = cases.filter((c) => {
      const key = normalize(`${c.statement}|${c.passage}`).toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    // A pair whose partner fell out above is no pair.
    const groups = new Map()
    for (const c of cases) if (c.pair) groups.set(c.pair, (groups.get(c.pair) ?? 0) + 1)
    cases = cases.map((c) => (c.pair && groups.get(c.pair) < 2 ? { ...c, pair: undefined } : c))
    const { open, holdout } = splitHoldout(cases, Number(o.holdout), Number(o.seed))
    save(outPath, open.map(publicCase))
    save(holdPath, holdout.map(publicCase))
    // Cases the judges disagreed on have no solution yet. They are published
    // without one, so that people can decide them from a file anyone can read.
    const border = [...load(W('judged.borderline.jsonl')), ...load(W('planted.judged.borderline.jsonl'))]
      .filter((c) => !o.family || c.family === o.family)
      .map((c) => ({ ...publicCase({ ...c, supported: null, kind: null, agreement: c.why }), ...(c.pair ? { pair: undefined, variant_of: c.pair } : {}) }))
    save(borderPath, border)
    const sealed = readFileSync(holdPath, 'utf8')
    writeFileSync(join(o['cases-dir'], `${o.name}-holdout.sha256`), `${shortHash(sealed, 64)}  ${o.name}-holdout.local.jsonl\n`)
    const describe = (list) => `${list.length} cases, ${list.filter((c) => !c.supported).length} errors (${list.filter((c) => !c.supported && c.origin === 'planted').length} planted)`
    console.log(`open: ${describe(open)} → ${outPath}\nholdout: ${describe(holdout)} → ${holdPath} (not committed; its hash is)\nborderline, for people: ${border.length} cases → ${borderPath}`)
  },

  async status() {
    const count = (f) => load(W(f)).length
    const topics = existsSync(W('topics.json')) ? JSON.parse(readFileSync(W('topics.json'), 'utf8')).length : 0
    console.log(`work folder: ${o.work}`)
    for (const [name, n] of [
      ['topics', topics], ['pages', count('pages.jsonl')], ['texts', count('texts.jsonl')], ['candidates', count('candidates.jsonl')],
      ['judged', count('judged.jsonl')], ['decided', count('judged.decided.jsonl')], ['borderline', count('judged.borderline.jsonl')],
      ['planted', count('planted.jsonl')], ['planted, decided', count('planted.judged.decided.jsonl')], ['planted, screened', count('planted.screened.jsonl')],
    ]) console.log(`${name.padEnd(18)} ${n}`)
    const by = new Map()
    for (const c of costs) {
      const key = `${c.step} ${c.label}`
      const g = by.get(key) ?? { calls: 0, cost: 0, unknown: 0 }
      g.calls += 1
      g.cost += c.cost ?? 0
      g.unknown += c.cost === null || c.cost === undefined ? 1 : 0
      by.set(key, g)
    }
    console.log(`\ncosts recorded: ${spent.toFixed(2)} US dollars in ${costs.length} calls`)
    for (const [key, g] of by) console.log(`  ${key}: ${g.calls} calls, ${g.cost.toFixed(2)} US dollars${g.unknown ? `, ${g.unknown} without a price` : ''}`)
  },
}

/** The "Rule" sections of FM-01 to FM-14, for writers who get the rules. */
function rulesText() {
  return Array.from({ length: 14 }, (_, i) => `FM-${String(i + 1).padStart(2, '0')}`)
    .map((id) => {
      const text = readFileSync(join(ROOT, 'method', `${id}.md`), 'utf8')
      return `### ${/^# (.+)$/m.exec(text)[1]}\n\n${/^## Rule\n([\s\S]*?)(?=^## )/m.exec(text)[1].trim()}`
    })
    .join('\n\n')
}

if (!steps[step]) {
  console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 26).join('\n'))
  process.exit(2)
}
await steps[step]()
if (failedCalls > 0) {
  console.error(`${failedCalls} calls of the command failed`)
  process.exitCode = 1
}
