// Pilot 2: does a second check find more than the writer checking its own text?
// See benchmark/preregistration-1.0.md, part C, and benchmark/pilot2/README.md.
//
//   node benchmark/pilot2/pilot2.mjs STEP [options]
//
// The texts come from the forge, in the same work folder:
//   node benchmark/forge/forge.mjs topics|fetch|write --work benchmark/pilot2/work ...
//
// Steps:
//   check  --arm S|F|FX --writer LABEL --command C --label L   check and correct the texts of one writer
//   judge  --command C --label L                               judge every sentence of every arm, blind
//   score  [--samples 10000] [--seed 1]                        the main value, the criterion, the rest
//   status                                                     what the work folder holds and cost
//
// Arm 0 is the texts as written. S gives the writer its own task, pages and
// answer back. F gives a separate run only sentence, quote, text before the
// quote and source title (FM-15). FX is F with a checker of the other provider;
// which one that is, is up to the command given. --topics T001,T002 limits a
// step to some topics, for the trial. --budget USD stops before a call once the
// recorded costs reach it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { contextBefore } from '../../tool/quote.mjs'
import { callCommand, extractJson, pool, unwrap } from '../command.mjs'
import { shortHash } from '../forge/lib.mjs'
import { ROOT, random, readJsonl, ruleText } from '../lib.mjs'
import { applyRound, bootstrapDiff, criterion, finalSentences, startState, topicShares } from './lib.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    work: { type: 'string', default: join(ROOT, 'benchmark/pilot2/work') },
    arm: { type: 'string' },
    writer: { type: 'string' },
    command: { type: 'string' },
    label: { type: 'string' },
    topics: { type: 'string' },
    parallel: { type: 'string', default: '4' },
    'max-chars': { type: 'string', default: '12000' },
    budget: { type: 'string' },
    samples: { type: 'string', default: '10000' },
    seed: { type: 'string', default: '1' },
  },
})
const step = positionals[0]
const ARMS = ['S', 'F', 'FX']
const W = (...p) => join(o.work, ...p)
const load = (path) => (existsSync(path) ? readJsonl(path) : [])
const save = (path, rows) => writeFileSync(path, rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''))
const prompt = (file, values) => readFileSync(file, 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => values[k] ?? '')
const own = (name) => join(ROOT, 'benchmark/pilot2/prompts', `${name}.md`)
const fail = (message) => {
  console.error(message)
  process.exit(2)
}
const need = (...names) => {
  const missing = names.filter((n) => !o[n])
  if (missing.length) fail(`${step} needs ${missing.map((n) => `--${n}`).join(', ')}`)
}
const onlyTopics = o.topics ? new Set(o.topics.split(',')) : null
const inScope = (t) => !onlyTopics || onlyTopics.has(t.topic)
let failedCalls = 0
let failedTexts = 0

// Every call is recorded with its cost, arm and text in work/costs.jsonl.
const costPath = W('costs.jsonl')
const costs = load(costPath)
// The forge writes into the same file; only the calls of this script count here.
const OWN = new Set(['check', 'judge'])
let spent = costs.filter((c) => OWN.has(c.step)).reduce((n, c) => n + (c.cost ?? 0), 0)
const budget = o.budget === undefined ? null : Number(o.budget)
if (budget !== null && !(budget > 0)) fail('--budget must be US dollars, for example 30')

async function ask(input, open, meta) {
  if (budget !== null && spent >= budget) fail(`the budget of ${budget} US dollars is used up (${spent.toFixed(2)} recorded). Nothing more is started.`)
  const { out, code } = await callCommand(o.command, input)
  if (code !== 0) {
    failedCalls += 1
    console.error(`the command exited with code ${code}`)
  }
  const { answer, cost, usage } = unwrap(out)
  spent += cost ?? 0
  const row = { at: new Date().toISOString(), step, label: o.label, cost, usage, code, ...meta }
  costs.push(row)
  writeFileSync(costPath, `${JSON.stringify(row)}\n`, { flag: 'a' })
  return extractJson(answer, open)
}

const pages = () => load(W('pages.jsonl'))
const pageText = (p) => readFileSync(W(p.file), 'utf8')
const topicPages = (all, topic) => all.filter((p) => p.topic === topic)
const pageList = (list) => list.map((p) => `### ${p.id}: ${p.title}\n\n${pageText(p).slice(0, Number(o['max-chars']))}`).join('\n\n')

/** The writer's task, rebuilt as the forge gave it. */
function writerTask(text, list) {
  const rules = text.rules
    ? `Apply these rules:\n\n${ruleText(Array.from({ length: 14 }, (_, i) => `FM-${String(i + 1).padStart(2, '0')}`))}`
    : ''
  return prompt(join(ROOT, 'benchmark/forge/prompts/write.md'), { lang: text.lang, rules, question: text.question, pages: pageList(list) })
}

const steps = {
  async check() {
    need('arm', 'writer', 'command', 'label')
    if (!ARMS.includes(o.arm)) fail(`--arm must be one of ${ARMS.join(', ')}`)
    const all = pages()
    // S gets the writer's task back; that only holds if the pages are as they were.
    for (const p of all) if (p.sha256 && shortHash(pageText(p), 64) !== p.sha256) fail(`${p.file} has changed since it was fetched`)
    const byId = new Map(all.map((p) => [p.id, p]))
    const out = W('arms', `${o.arm}.jsonl`)
    mkdirSync(W('arms'), { recursive: true })
    const done = load(out)
    const have = new Set(done.map((t) => t.id))
    const texts = load(W('texts.jsonl')).filter((t) => t.writer === o.writer && inScope(t) && !have.has(t.id))
    if (texts.length === 0) console.log(`no text of "${o.writer}" left to check in arm ${o.arm}`)
    const rules = ruleText()
    await pool(texts, Number(o.parallel), async (text) => {
      let state = startState(text.sentences)
      let pending = state.map((s) => s.id)
      const list = topicPages(all, text.topic)
      for (let round = 1; round <= 3 && pending.length; round += 1) {
        const meta = { arm: o.arm, text: text.id, round }
        let answers
        if (o.arm === 'S') {
          const answer = JSON.stringify({ sentences: text.sentences }, null, 1)
          const todo = state.filter((s) => pending.includes(s.id)).map(({ id, text: t, source, quote }) => ({ id, text: t, source, quote }))
          answers = await ask(prompt(own('check-self'), { rules, task: writerTask(text, list), answer, sentences: JSON.stringify(todo, null, 1) }), '[', meta)
        } else {
          const cases = state.filter((s) => pending.includes(s.id)).map((s) => {
            const page = byId.get(s.source)
            return { id: s.id, source: page?.title ?? s.source, context: page ? contextBefore(s.quote, pageText(page)) : '', quote: s.quote, sentence: s.text }
          })
          answers = await ask(prompt(own('check-second'), { rules, cases: JSON.stringify(cases, null, 1) }), '[', meta)
        }
        if (!Array.isArray(answers)) {
          // A call without a usable answer leaves the text out, so that a later run checks it again.
          console.error(`${text.id}: round ${round} got no usable answer; the text is not saved`)
          failedTexts += 1
          return
        }
        ;({ state, pending } = applyRound(state, pending, answers, { canRequote: o.arm === 'S' }))
      }
      const { sentences, ...rest } = text
      done.push({ ...rest, arm: o.arm, checker: o.label, sentences: finalSentences(state), log: state })
      save(out, done)
    })
    const mine = done.filter((t) => t.writer === o.writer)
    const count = (s) => mine.flatMap((t) => t.log).filter((x) => x.status === s).length
    console.log(`arm ${o.arm}, ${o.writer}: ${mine.length} texts; sentences kept ${count('kept')}, corrected ${count('corrected')}, removed ${count('removed')}, unchecked ${count('unchecked')}`)
  },

  async judge() {
    need('command', 'label')
    const all = pages()
    const verdictPath = W('judged.jsonl')
    const judged = load(verdictPath)
    const verdicts = new Map(judged.filter((j) => j.kind === 'sentence').map((j) => [j.id, j]))
    const answered = new Map(judged.filter((j) => j.kind === 'text').map((j) => [j.id, j]))
    const guideline = readFileSync(join(ROOT, 'benchmark/guideline.md'), 'utf8').replace(/^# .+\n/, '')
    const topics = new Map()
    for (const v of versions().filter(inScope)) topics.set(v.topic, [...(topics.get(v.topic) ?? []), v])
    await pool([...topics], Number(o.parallel), async ([topic, list]) => {
      // The judge sees each sentence once, whatever arm it is from, and texts only by a hash.
      // A text to judge brings all its sentences, judged before or not, so that the judge can read it.
      const open = list.filter((v) => !answered.has(v.key))
      const sentences = new Map()
      for (const v of list) for (const s of v.items) if (!verdicts.has(s.key) || open.includes(v)) sentences.set(s.key, { id: s.key, sentence: s.text })
      const texts = open.map((v) => ({ id: v.key, question: v.question, sentences: v.items.map((s) => s.key) }))
      if (sentences.size === 0 && texts.length === 0) return
      // Shuffled, so that the order does not show which sentences and texts come from a check.
      const input = prompt(own('judge'), {
        guideline,
        pages: pageList(topicPages(all, topic)),
        sentences: JSON.stringify(shuffle([...sentences.values()], topic), null, 1),
        texts: JSON.stringify(shuffle(texts, topic), null, 1),
      })
      const answer = await ask(input, '{', { topic })
      for (const s of answer?.sentences ?? []) {
        // The first verdict on a sentence stays.
        if (!sentences.has(s?.id) || verdicts.has(s.id) || !['fully', 'partly', 'not'].includes(s.verdict)) continue
        const row = { kind: 'sentence', id: s.id, verdict: s.verdict, reason: s.reason ?? '', judge: o.label }
        verdicts.set(s.id, row)
        judged.push(row)
      }
      for (const t of answer?.texts ?? []) {
        if (!texts.some((x) => x.id === t?.id) || typeof t.answered !== 'boolean') continue
        const row = { kind: 'text', id: t.id, answered: t.answered, judge: o.label }
        answered.set(t.id, row)
        judged.push(row)
      }
      save(verdictPath, judged)
    })
    const missing = versions().filter(inScope).flatMap((v) => v.items).filter((s) => !verdicts.has(s.key)).length
    console.log(`${verdicts.size} sentences and ${answered.size} texts judged; ${missing} sentences still without a verdict. Run the step again to ask for them.`)
  },

  async score() {
    const judged = load(W('judged.jsonl'))
    const verdicts = new Map(judged.filter((j) => j.kind === 'sentence').map((j) => [j.id, j.verdict]))
    const answered = new Map(judged.filter((j) => j.kind === 'text').map((j) => [j.id, j.answered]))
    const every = versions().filter(inScope)
    const arms = ['0', ...ARMS].filter((a) => every.some((v) => v.arm === a))
    // Only texts that exist in every arm count, so that the arms stay paired.
    const inAll = new Set([...new Set(every.map((v) => v.text))].filter((id) => arms.every((a) => every.some((v) => v.arm === a && v.text === id))))
    const all = every.filter((v) => inAll.has(v.text))
    const left = new Set(every.map((v) => v.text)).size - inAll.size
    if (left) console.log(`${left} texts are left out, because not every arm has them.\n`)
    const shares = new Map()
    console.log('| Arm | Texts | Sentences | Objected | Share, averaged over topics | Answered |\n|---|---|---|---|---|---|')
    for (const arm of arms) {
      const list = all.filter((v) => v.arm === arm).map((v) => ({ topic: v.topic, sentences: v.items.map((s) => s.key), answered: answered.get(v.key) }))
      const { shares: s, unjudged, unjudgedTexts } = topicShares(list, verdicts)
      shares.set(arm, s)
      const sum = (k) => [...s.values()].reduce((n, t) => n + t[k], 0)
      const avg = (k) => [...s.values()].reduce((n, t) => n + t[k], 0) / s.size
      console.log(`| ${arm} | ${list.length} | ${sum('sentences')} | ${sum('objected')} | ${pct(avg('share'))} | ${pct(avg('answeredShare'))} |${unjudged ? ` ${unjudged} sentences without a verdict.` : ''}${unjudgedTexts ? ` ${unjudgedTexts} texts without a verdict on the question.` : ''}`)
    }
    const diff = (a, b, k) => {
      const paired = (arm) => new Map([...shares.get(arm)].map(([t, v]) => [t, v[k]]))
      return bootstrapDiff(paired(a), paired(b), { samples: Number(o.samples), seed: Number(o.seed) })
    }
    const line = (name, d) => console.log(`| ${name} | ${d.topics} | ${pts(d.diff)} | ${pts(d.low)} to ${pts(d.high)} |`)
    console.log('\n| Difference in points | Topics | Difference | 95 % interval |\n|---|---|---|---|')
    const pairs = [['S', 'F', 'F minus S'], ['0', 'F', 'F minus 0'], ['F', 'FX', 'FX minus F']].filter(([a, b]) => shares.has(a) && shares.has(b))
    for (const [a, b, name] of pairs) {
      line(`objected, ${name}`, diff(a, b, 'share'))
      line(`answered, ${name}`, diff(a, b, 'answeredShare'))
    }
    if (shares.has('S') && shares.has('F')) {
      const c = criterion(diff('S', 'F', 'share'), diff('S', 'F', 'answeredShare'))
      console.log(`\nCriterion (F at least 3 points fewer objections than S, interval below zero, and at most 5 points fewer answered questions): ${c.met ? 'met' : 'not met'}`)
    }
    console.log('\n| Arm | Calls | Cost in US dollars | Output tokens | Words per text |\n|---|---|---|---|---|')
    for (const arm of arms) {
      const rows = load(costPath).filter((c) => c.step === 'check' && c.arm === arm)
      const words = all.filter((v) => v.arm === arm).map((v) => v.items.reduce((n, s) => n + s.text.split(/\s+/).filter(Boolean).length, 0))
      const cost = rows.some((r) => r.cost === null) ? 'unknown' : rows.reduce((n, r) => n + r.cost, 0).toFixed(2)
      const out = rows.reduce((n, r) => n + (r.usage?.output_tokens ?? r.usage?.completion_tokens ?? 0), 0)
      console.log(`| ${arm} | ${rows.length} | ${arm === '0' ? '-' : cost} | ${arm === '0' ? '-' : out} | ${Math.round(words.reduce((a, b) => a + b, 0) / Math.max(words.length, 1))} |`)
    }
  },

  async status() {
    const texts = load(W('texts.jsonl'))
    console.log(`${texts.length} texts, ${new Set(texts.map((t) => t.topic)).size} topics`)
    for (const arm of ARMS) console.log(`arm ${arm}: ${load(W('arms', `${arm}.jsonl`)).length} texts checked`)
    const judged = load(W('judged.jsonl'))
    console.log(`judged: ${judged.filter((j) => j.kind === 'sentence').length} sentences, ${judged.filter((j) => j.kind === 'text').length} texts`)
    const by = new Map()
    for (const c of load(costPath).filter((x) => OWN.has(x.step))) by.set(`${c.step} ${c.arm ?? ''} ${c.label}`, (by.get(`${c.step} ${c.arm ?? ''} ${c.label}`) ?? 0) + (c.cost ?? 0))
    for (const [k, v] of by) console.log(`${k}: ${v.toFixed(2)} US dollars`)
    console.log(`total: ${spent.toFixed(2)} US dollars`)
  },
}

/** A fixed shuffle for each topic. */
function shuffle(items, topic) {
  const next = random(parseInt(shortHash(topic), 16))
  return items.map((x) => [next(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x)
}

const pct = (x) => `${(100 * x).toFixed(1)} %`
const pts = (x) => `${x >= 0 ? '+' : ''}${(100 * x).toFixed(1)}`

/**
 * Every version of every text: arm 0 as written and each checked arm. A
 * sentence's key depends only on topic and wording, so that the same sentence
 * gets one verdict whatever arm it is from. A text's key hides its arm.
 */
function versions() {
  const out = []
  const add = (arm, t) =>
    out.push({
      arm, topic: t.topic, question: t.question, text: t.id, key: `V-${shortHash(`${arm}|${t.id}`, 10)}`,
      items: t.sentences.map((s) => ({ text: s.text, key: `S-${shortHash(`${t.topic}|${s.text}`, 10)}` })),
    })
  for (const t of load(W('texts.jsonl'))) add('0', t)
  for (const arm of ARMS) for (const t of load(W('arms', `${arm}.jsonl`))) add(arm, t)
  return out
}

if (!steps[step]) {
  console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 20).join('\n'))
  process.exit(2)
}
mkdirSync(o.work, { recursive: true })
await steps[step]()
if (failedCalls > 0) console.error(`${failedCalls} calls of the command failed`)
if (failedTexts > 0) console.error(`${failedTexts} texts were not saved. Run the step again to check them.`)
if (failedCalls > 0 || failedTexts > 0) process.exitCode = 1
