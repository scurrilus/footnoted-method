// Pure parts of pilot 2: the correction loop, the scores and the bootstrap.
import { random } from '../lib.mjs'

export const VERDICTS = ['fully', 'partly', 'not']
export const MAX_CORRECTIONS = 2

/** The sentences of a text as the check loop tracks them. */
export const startState = (sentences) =>
  sentences.map((s, i) => ({ id: `s${i + 1}`, text: s.text, source: s.source, quote: s.quote, original: s.text, corrections: 0, status: 'pending' }))

/**
 * Applies one round of a checker's answers. A sentence the checker accepts is
 * done. One it objects to is corrected, at most MAX_CORRECTIONS times, and then
 * checked again. After that, or without a corrected text, it is removed. A
 * sentence without an answer is left unchecked. `canRequote` lets the checker
 * change the quote and the source, as the writer can in arm S.
 */
export function applyRound(state, pending, answers, { canRequote = false } = {}) {
  const byId = new Map(answers.filter((a) => a && typeof a.id === 'string').map((a) => [a.id, a]))
  const next = []
  const out = state.map((s) => {
    if (!pending.includes(s.id)) return s
    const a = byId.get(s.id)
    if (!a || !VERDICTS.includes(a.verdict)) return { ...s, status: 'unchecked' }
    if (a.verdict === 'fully') return { ...s, status: s.corrections > 0 ? 'corrected' : 'kept' }
    const text = typeof a.text === 'string' ? a.text.trim() : ''
    if (s.corrections >= MAX_CORRECTIONS || !text) return { ...s, status: 'removed', reason: a.reason ?? '' }
    next.push(s.id)
    const requote = canRequote && typeof a.quote === 'string' && a.quote.trim()
    return {
      ...s,
      text,
      ...(requote ? { quote: a.quote.trim(), source: typeof a.source === 'string' && a.source ? a.source : s.source } : {}),
      corrections: s.corrections + 1,
      status: 'pending',
      reason: a.reason ?? '',
    }
  })
  return { state: out, pending: next }
}

/** The sentences that stay in the text after the check. */
export const finalSentences = (state) =>
  state.filter((s) => s.status !== 'removed').map(({ text, source, quote }) => ({ text, source, quote }))

/**
 * Per topic: the counts, the share of sentences objected to (`share`) and the
 * share of texts that answer their question (`answeredShare`). `versions` are { topic, sentences: [key], answered }.
 * `verdicts` maps a sentence key to fully, partly or not. Sentences without a
 * verdict are left out and counted, and so are texts without a verdict on their
 * question.
 */
export function topicShares(versions, verdicts) {
  const topics = new Map()
  let unjudged = 0
  let unjudgedTexts = 0
  for (const v of versions) {
    const t = topics.get(v.topic) ?? { objected: 0, sentences: 0, answered: 0, texts: 0 }
    for (const key of v.sentences) {
      const verdict = verdicts.get(key)
      if (!verdict) {
        unjudged += 1
        continue
      }
      t.sentences += 1
      if (verdict !== 'fully') t.objected += 1
    }
    // A text without a verdict on its question is left out of that share and counted.
    if (typeof v.answered !== 'boolean') unjudgedTexts += 1
    else {
      t.texts += 1
      if (v.answered) t.answered += 1
    }
    topics.set(v.topic, t)
  }
  const shares = new Map([...topics].map(([topic, t]) => [topic, { ...t, share: t.sentences ? t.objected / t.sentences : 0, answeredShare: t.texts ? t.answered / t.texts : 0 }]))
  return { shares, unjudged, unjudgedTexts }
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN)

/**
 * Difference B minus A of a per-topic value, averaged over the topics both
 * have, with a 95 % interval from resampling topics.
 */
export function bootstrapDiff(a, b, { samples = 10000, seed = 1 } = {}) {
  const topics = [...a.keys()].filter((t) => b.has(t)).sort()
  const diffs = topics.map((t) => b.get(t) - a.get(t))
  const next = random(seed)
  const means = []
  for (let i = 0; i < samples; i += 1) {
    let sum = 0
    for (let j = 0; j < diffs.length; j += 1) sum += diffs[Math.floor(next() * diffs.length)]
    means.push(sum / diffs.length)
  }
  means.sort((x, y) => x - y)
  const at = (q) => means[Math.min(means.length - 1, Math.max(0, Math.floor(q * means.length)))]
  return { topics: topics.length, diff: mean(diffs), low: at(0.025), high: at(0.975) }
}

/** The preregistered criterion of part C, on differences F minus S in shares. */
export function criterion(objected, answered) {
  const fewerObjections = objected.diff <= -0.03 && objected.high < 0
  const answersKept = answered.diff >= -0.05
  return { met: fewerObjections && answersKept, fewerObjections, answersKept }
}
